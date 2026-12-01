import React, { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { 
  Share2, Printer, Check, Copy, ExternalLink, Calendar, MapPin, Clock, 
  Bed, Camera, Utensils, Car, Plane, Info, Phone, Mail, ChevronDown, 
  ChevronRight, X, Smartphone, MessageSquare, ArrowRight, Compass, 
  Shield, User, Globe, AlertCircle, HelpCircle, CheckCircle2, Sparkles, 
  Send, Download, Heart, ArrowUpRight, XCircle, ArrowUp,
  Bus, Ship, Footprints, TramFront, TrainFront, CarTaxiFront, Luggage,
  Megaphone, Map as MapIcon, FileText, MessageCircle
} from "lucide-react"
import { itineraryDocsApi, inquiriesApi, authApi, isAdmin, tripsApi } from "../lib/api"
import RouteMapVisualizer from "../components/RouteMapVisualizer"
import Logo from "../components/Logo"
import DateInput from "../components/DateInput"
import { generateAndDownloadBrochurePdf } from "../utils/itineraryPdfGenerator"
import { formatDate, formatDateRange, formatDateTime } from "../utils/dates"
import {
  normalizeExternalUrl,
  getTransportMode,
  formatItemDateTime,
  getAttachmentSizeLabel,
  resolveUploadUrl,
} from "../features/itineraries/itineraryUtils"
import { renderFormattedText } from "../features/itineraries/FormattedText"

import { DESTINATION_PHOTOS, resolveDestinationPhoto, getDefaultSections } from "../components/ItineraryEditor"

// Placeholder texts older builder versions saved into new sections; never shown.
const PLACEHOLDER_TEXTS = new Set(["enter subtitle", "enter headline", "enter title"])
const cleanPlaceholder = (value) => (typeof value === "string" && PLACEHOLDER_TEXTS.has(value.trim().toLowerCase()) ? "" : value)

// Icon of a transport item, following its transport mode (client 2.16).
const TRANSPORT_MODE_ICONS = {
  flight: Plane,
  train: TrainFront,
  car: Car,
  coach: Bus,
  ferry: Ship,
  walking: Footprints,
  metro: TramFront,
  taxi: CarTaxiFront,
  own: Luggage,
  other: ArrowRight,
}

// Feedback entries store an ISO timestamp; older entries hold a display string.
const formatFeedbackDate = (value) => {
  if (!value) return ""
  if (/^\d{4}-\d{2}-\d{2}(T|$)/.test(String(value))) return formatDateTime(value, String(value))
  return String(value)
}

const descriptionStyle = { whiteSpace: "pre-line", wordBreak: "break-word" }

// Authentic high-fidelity architectural photo palette ensuring unique, sequential images across all sections
export const ARCHITECTURAL_IMAGE_PALETTE = [
  "/destinations/hero-architecture.jpg",
  "/destinations/trip-tokyo.jpg",
  "/destinations/trip-barcelona.jpg",
  "/rotterdam-cube-houses.jpg",
  "/destinations/trip-chicago.jpg",
  "/destinations/trip-copenhagen.jpg",
  "/vitra-campus.jpg",
  "/destinations/trip-porto.jpg",
  "/basel-rhine.jpg",
  "/destinations/trip-marrakech.jpg",
  "/destinations/trip-brasilia.jpg",
  "/destinations/trip-mexico.jpg",
  "/ronchamp-chapel.jpg",
  "/src/assets/blog/south-of-france.jpg",
  "/src/assets/blog/berlin.jpg",
  "/destinations/tailor_made_trips.jpg",
  "/destinations/hero-architecture.jpg",
  "/src/assets/blog/china-real-architecture.jpg"
]

export function getSectionImage(sec, secIdx, totalSections, connectedTrip, itineraryName = "", destination = "") {
  if (sec?.image && typeof sec.image === "string" && sec.image.trim().length > 0 && !sec.image.includes("hero-booking.jpg")) {
    return sec.image
  }

  // 1. Check if section title/subtitle/headline/location matches a destination
  const secMatch = resolveDestinationPhoto(sec?.title) ||
                   resolveDestinationPhoto(sec?.subtitle) ||
                   resolveDestinationPhoto(sec?.headline) ||
                   (sec?.locations && Array.isArray(sec.locations) && sec.locations[0]?.text ? resolveDestinationPhoto(sec.locations[0].text) : null)
  if (secMatch) return secMatch

  // 2. Cover / Title section matches the itinerary name or destination
  if (secIdx === 0 || sec?.id === "sec-title" || sec?.type === "title") {
    const mainMatch = resolveDestinationPhoto(itineraryName) || resolveDestinationPhoto(destination) || connectedTrip?.cover_image
    if (mainMatch) return mainMatch
  }

  // 3. Connected trip gallery
  if (connectedTrip?.gallery && Array.isArray(connectedTrip.gallery) && connectedTrip.gallery[secIdx]) {
    return connectedTrip.gallery[secIdx]
  }

  // 4. Sequential architectural palette
  return ARCHITECTURAL_IMAGE_PALETTE[secIdx % ARCHITECTURAL_IMAGE_PALETTE.length]
}

// High-fidelity reference data matching the WeTravel Le Corbusier presentation
const SAMPLE_LE_CORBUSIER_SECTIONS = [
  {
    id: "sec-intro",
    type: "title",
    title: "LE CORBUSIER ROUTE: FRANCE AND SWITZERLAND",
    subtitle: "Introduction",
    headline: "This 5-day trip through France (Rhône and Franche-Comté), Switzerland (mainly the city of Basel), and Germany (home to the Vitra Campus) combines visits to some of Le Corbusier's (1887-1965) major modern works with some of the most interesting contemporary architecture in the region.\n\nBorn in La Chaux-de-Fonds (canton of Neuchâtel, Switzerland) in an area not far from the places we will visit, the Swiss architect built works throughout these territories during different stages of his life. Le Corbusier is perhaps the quintessential architect-artist, the architect most studied in many European architecture universities, due to his ambition and influence throughout the 20th century.\n\nIn this case, touring some of his buildings, which come in a variety of types, can be considered an important experience in the professional training and/or inspiration of an architect.",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:WE4At2bAQEiTqv6A65s9,cache:2628000/WE4At2bAQEiTqv6A65s9",
    illustrationImage: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:DPVvmkWYT6qvYbp2S1cI,cache:2628000/DPVvmkWYT6qvYbp2S1cI",
    destination: "France and Switzerland",
    dateRange: "September 12-16, 2026",
    items: []
  },
  {
    id: "sec-architectural-tour",
    type: "overview",
    title: "ARCHITECTURAL TOUR",
    subtitle: "Overview & Highlights",
    headline: "An immersive journey through the European heartland of modernism. Discover landmark buildings, private design pavilions, and sacred concrete sanctuaries crafted by Le Corbusier, Tadao Ando, Herzog & de Meuron, Frank Gehry, and Zaha Hadid.",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:YceO0KiRESLprpYkiEfA,cache:2628000/YceO0KiRESLprpYkiEfA",
    items: []
  },
  {
    id: "sec-day1",
    type: "content",
    title: "DAY 1 - ARRIVAL AND BASEL ARCHITECTURE TOUR",
    subtitle: "12-September-2026",
    headline: "Explore Basel's Architectural Landmarks and Rhine",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:n7c7ZZipQ2S9MvzTwA7d,cache:2628000/n7c7ZZipQ2S9MvzTwA7d",
    items: [
      {
        id: "d1-flight",
        type: "flight",
        title: "Flight from your city of origin",
        icon: "plane",
        airline: "Swiss International Air Lines",
        flightNumber: "LX 1420",
        depDate: "Sep 12, 2026",
        depTime: "09:30",
        depAirportCode: "Origin Airport",
        arrDate: "Sep 12, 2026",
        arrTime: "11:45",
        arrAirportCode: "Basilea (BSL)",
        description: "Scheduled flight to Basel EuroAirport. Welcome assistance upon arrival at the gate."
      },
      {
        id: "d1-transfer",
        type: "transport",
        title: "Private bus transfer: Basel Airport to Hotel",
        icon: "bus",
        depAddress: "Basel EuroAirport",
        arrAddress: "DASBREITEHOTEL, Basel",
        depTime: "12:15",
        arrTime: "12:45",
        notes: "Not included, Upon request",
        description: "Comfortable private coach transfer from the airport terminal to our centrally located design hotel in Basel."
      },
      {
        id: "d1-hotel",
        type: "accommodation",
        title: "DASBREITEHOTEL",
        icon: "bed",
        checkInDate: "Saturday, Sep 12, 2026",
        checkInTime: "14:00",
        roomType: "Design Superior Double / Twin Room",
        address: "DASBREITEHOTEL, Zürcherstrasse 149, 4052 Basel, Switzerland",
        phone: "+41 (0) 61 315 65 65",
        email: "mail@dasbreitehotel.ch",
        website: "https://dasbreitehotel.ch",
        description: "Arrival and check-in at the hotel in Basel, DASBREITEHOTEL, located in the center of Basel. A stylish modern hotel known for its understated Swiss aesthetic, sustainable operations, and panoramic tram connectivity."
      },
      {
        id: "d1-activity",
        type: "activity",
        title: "Basel Architecture Walking Tour",
        icon: "camera",
        time: "17:00",
        duration: "2.5 h",
        description: "Architectural Route Basel – City Center, St. Alban, north riverfront. A walk through the historic center of Basel, viewing some of the following buildings (exterior or panoramic view): Museum of Cultures (Herzog & de Meuron), the Gothic Basel Cathedral, the recently renovated city casino by Herzog & de Meuron (2016-2020), Basel Theatre (Schwarz & Gutmann, 1975), where we will enter the Public Foyer, Kunstmuseum Basel and its extension (Christ & Gantenbein, 2016). Cross the Rhine via the Wettsteinbrücke to visit various buildings on the north bank of the Rhine and the Basel fair area, Messe Basel (2013), designed by Herzog & de Meuron, which serves as the center for all exhibitions held in Basel each year. Next, we will see a residential building by Jessenvollenweider, and Warteck, a coworking space created from the renovation of a former local brewery (Fabian Nichele and Stefan Eisele, 2013). Finally, we will approach the global headquarters of the famous pharmaceutical company Roche, to observe the Roche Tour 1 and Roche Tour 2 towers that have changed the city's skyline (Herzog & de Meuron). We will walk along the riverfront to the Tinguely Museum (Mario Botta, 1996). From there, we will cross the Rhine again to explore the St. Alban neighborhood, strolling along the St. Alban Rheinweg. Finally, we will visit the Helvetia Campus Basel, the headquarters of an insurance company formed by the renovation of two 1950s buildings and an extension by Herzog & de Meuron (2024)."
      },
      {
        id: "d1-dinner",
        type: "meal",
        title: "Dinner Suggestions and Free Evening",
        icon: "utensils",
        description: "Free time to stroll and dine, restaurant suggestions will be provided. Free return and overnight stay at the Dasbreitehotel am Rhein in Basel."
      }
    ]
  },
  {
    id: "sec-day2",
    type: "content",
    title: "DAY 2 - BASILEA, VITRA, RONCHAMP, BESANÇON",
    subtitle: "13- September-2026",
    headline: "Architectural Tour: Dreispitz, Vitra, Ronchamp, Besançon",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:rqUXRRqQpGP7SxmlnCZW,cache:2628000/rqUXRRqQpGP7SxmlnCZW",
    items: [
      {
        id: "d2-breakfast",
        type: "meal",
        title: "Breakfast included in the hotel",
        icon: "utensils",
        description: "Breakfast at the hotel (included). Hotel check-out - luggage pickup."
      },
      {
        id: "d2-dreispitz",
        type: "activity",
        title: "Architectural Tour Dreispitz district",
        icon: "camera",
        time: "8:30",
        duration: "1 h",
        description: "Architectural visit to Dreispitz, a neighborhood that has undergone significant urban transformation in the last decade. Among the buildings to see are the Helsinki Dreispitz (Herzog & de Meuron, 2014), Dreispitz Campus of Art and Design (Christ & Gantenbein, 2008), and the recently inaugurated Kunsthaus Baselland (2024, Buchner Bründler). In the northern area \"Nordspitze\", Herzog & de Meuron plan to build the three tallest residential towers in Switzerland."
      },
      {
        id: "d2-vitra-transfer",
        type: "transport",
        title: "Route to Campus Vitra en Weil am Rhein",
        icon: "bus",
        depAddress: "Basilea",
        arrAddress: "Campus Vitra, Weil am Rhein, Germany",
        description: "Transfer by coach to the Vitra Campus in Weil am Rhein, Germany, home of the renowned furniture brand and a mecca of contemporary architecture initiated by the son of the brand's founders, Rolf Fehlbaum, in 1981."
      },
      {
        id: "d2-vitra-visit",
        type: "activity",
        title: "Guided visit to Vitra Campus",
        icon: "camera",
        time: "10:00",
        duration: "2 h",
        description: "Guided tour of the Vitra Campus facilities: Conference Pavilion (1st building by Tadao Ando outside Japan), Vitra Design Museum (1st building by Frank Gehry in Europe), Fire Station (Zaha Hadid, 1993, her first built project), VitraHaus (Herzog & de Meuron, 2010), and the Circular Production Hall by SANAA (2012)."
      },
      {
        id: "d2-lunch",
        type: "meal",
        title: "Lunch at Café Vitra",
        icon: "utensils",
        time: "12:00",
        description: "Free time to have lunch at the Vitra Café (not included)."
      },
      {
        id: "d2-kembs",
        type: "transport",
        title: "Departure towards the Kembs-Niffer lock",
        icon: "bus",
        depAddress: "Campus Vitra, Weil am Rhein, Germany",
        arrAddress: "Kembs-Niffer Lock, France",
        depTime: "13:30",
        description: "Reunion with the private coach and departure towards the Kembs-Niffer lock near Mulhouse. External visit of 2 small buildings designed by Le Corbusier next to the lock on the canal connecting the Rhine with the Rhône (1961)."
      },
      {
        id: "d2-ronchamp",
        type: "activity",
        title: "Oficial Guided visit to Ronchamp",
        icon: "camera",
        time: "15:30",
        duration: "1 h 30m",
        description: "Pilgrimage to Le Corbusier's supreme masterpiece (1955) situated atop the Bourlémont hill. Apart from the explanation of the Chapel, the visit introduces the bell tower by Jean Prouvé and the monastery for Poor Clare nuns designed by Renzo Piano (2011)."
      },
      {
        id: "d2-besancon-transfer",
        type: "transport",
        title: "Departure to Besançon",
        icon: "bus",
        depAddress: "Ronchamp",
        arrAddress: "Besançon",
        description: "Reunion on the coach and scenic transfer to Besançon."
      },
      {
        id: "d2-hotel",
        type: "accommodation",
        title: "Hôtel de Paris Besançon (or similar)",
        icon: "bed",
        checkInDate: "Sunday, Sep 13, 2026",
        address: "33 Rue des Granges, 25000 Besançon, France",
        phone: "+33 3 81 81 36 56",
        website: "https://www.besanconhoteldeparis.com/",
        description: "Arrival and check-in at the hotel in Besançon, Hôtel de Paris Besançon (or similar central boutique establishment)."
      }
    ]
  },
  {
    id: "sec-day3",
    type: "content",
    title: "DAY 3 - BESANÇON AND LA TOURETTE",
    subtitle: "14-September-2026",
    headline: "Architectural Tour of Besançon and La Tourette",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:mz2ALPyvQ9yaPA9UfBdV,cache:2628000/mz2ALPyvQ9yaPA9UfBdV",
    items: [
      {
        id: "d3-breakfast",
        type: "meal",
        title: "Breakfast at the Hotel",
        icon: "utensils",
        description: "Hotel breakfast and check-out. Loading of luggage onto the private coach."
      },
      {
        id: "d3-besancon-tour",
        type: "activity",
        title: "Architectural tour in Besançon",
        icon: "camera",
        time: "09:00",
        duration: "2.5 h",
        description: "The center of this city of Roman origin and its famous Vauban fortification. Visit the Cité des Arts / FRAC by Kengo Kuma (2012) and the ISBA School of Fine Arts by Josep Lluís Sert (1972)."
      },
      {
        id: "d3-bourg-transfer",
        type: "transport",
        title: "Transfer to Bourg-en-Bresse",
        icon: "bus",
        depAddress: "Besançon",
        arrAddress: "Bourg-en-Bresse",
        description: "Transfer by private coach to Bourg-en-Bresse for a midday stop."
      },
      {
        id: "d3-lunch",
        type: "meal",
        title: "Lunch in Bourg-en-Bresse",
        icon: "utensils",
        description: "Lunch at a traditional regional restaurant (optional)."
      },
      {
        id: "d3-latourette-transfer",
        type: "transport",
        title: "Departure to Convent of La Tourette",
        icon: "bus",
        depAddress: "Bourg-en-Bresse",
        arrAddress: "Convent of La Tourette, Éveux",
        description: "Departure to Éveux and arrival at the Dominican convent of Sainte Marie de La Tourette."
      },
      {
        id: "d3-latourette-visit",
        type: "activity",
        title: "Oficial guided visit to Convent of La Tourette",
        icon: "camera",
        time: "16:00",
        duration: "2 h",
        description: "Official visit to the convent with a specialist mediator. Explore Le Corbusier's musical light cannons, rough béton brut textures, monastic cells, and the crypt."
      },
      {
        id: "d3-leisure",
        type: "activity",
        title: "Evening at Leisure in Tourette Park",
        icon: "camera",
        description: "Free afternoon to walk through the landscaped Tourette park and surrounding woodland."
      },
      {
        id: "d3-dinner",
        type: "meal",
        title: "Dinner in the convent refectory",
        icon: "utensils",
        time: "19:00",
        description: "Dinner in the refectory: traditional community menu prepared by the monks with starter, main course, side dish, cheese, dessert, and wine (included)."
      },
      {
        id: "d3-hotel",
        type: "accommodation",
        title: "Convent of La Tourette",
        icon: "bed",
        checkInDate: "Monday, Sep 14, 2026",
        address: "Route de la Tourette, 69210 Éveux, France",
        website: "https://www.couventdelatourette.fr",
        description: "Overnight monastic stay at the Convent of La Tourette, a once-in-a-lifetime architectural experience to sleep inside Le Corbusier's UNESCO World Heritage complex."
      }
    ]
  },
  {
    id: "sec-day4",
    type: "content",
    title: "DAY 4 - LA TOURETTE, FIRMINY AND LYON",
    subtitle: "15-September-2026",
    headline: "The Le Corbusier Site at Firminy-Vert & Arrival in Lyon",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:HRYffrnYR6yPv3pSYgxu,cache:2628000/HRYffrnYR6yPv3pSYgxu",
    items: [
      {
        id: "d4-breakfast",
        type: "meal",
        title: "Monastic Breakfast at the Convent",
        icon: "utensils",
        time: "08:00",
        description: "Silent breakfast in the convent refectory followed by luggage collection."
      },
      {
        id: "d4-firminy-transfer",
        type: "transport",
        title: "Private coach transfer to Firminy",
        icon: "bus",
        depAddress: "Éveux",
        arrAddress: "Firminy-Vert",
        description: "Transfer through the Rhône-Alpes valley to the mining enclave of Firminy."
      },
      {
        id: "d4-firminy",
        type: "activity",
        title: "Guided Tour of Firminy-Vert Architectural Complex",
        icon: "camera",
        time: "11:00",
        duration: "3.5 h",
        description: "Explore the largest Le Corbusier architectural ensemble in Europe: the conical Saint-Pierre Church (completed by José Oubrerie in 2006), the Stadium, the Maison de la Culture, and the Unité d'Habitation."
      },
      {
        id: "d4-lyon-transfer",
        type: "transport",
        title: "Transfer to Lyon & Hotel Check-in",
        icon: "bus",
        depAddress: "Firminy",
        arrAddress: "Lyon City Center Hotel",
        description: "Coach transit to Lyon. Check-in at central boutique design hotel in the Presqu'île district."
      },
      {
        id: "d4-dinner",
        type: "meal",
        title: "Dinner in Lyon Bouchon",
        icon: "utensils",
        description: "Evening free to explore historic Vieux Lyon and enjoy dinner in a traditional culinary bouchon."
      }
    ]
  },
  {
    id: "sec-day5",
    type: "content",
    title: "DAY 5 - LYON CONTEMPORARY AND HISTORIC ARCHITECTURE",
    subtitle: "16-September-2026",
    headline: "Lyon Confluence & Contemporary Heritage Exploration",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:GVWVHVN2SKu2LgO3iXvm,cache:2628000/GVWVHVN2SKu2LgO3iXvm",
    items: [
      {
        id: "d5-breakfast",
        type: "meal",
        title: "Breakfast at the Hotel",
        icon: "utensils",
        description: "Breakfast at the hotel and luggage storage."
      },
      {
        id: "d5-lyon",
        type: "activity",
        title: "Musée des Confluences & Docks District",
        icon: "camera",
        time: "09:30",
        duration: "3 h",
        description: "Exploration of the futuristic Musée des Confluences by Coop Himmelb(l)au, the Orange Cube and Green Cube by Jakob + MacFarlane, and Euronews headquarters along the Saône river."
      },
      {
        id: "d5-farewell",
        type: "meal",
        title: "Farewell Architectural Group Lunch",
        icon: "utensils",
        time: "13:00",
        description: "Concluding lunch overlooking the Confluence marina with tour directors and guide architects."
      },
      {
        id: "d5-departure",
        type: "transport",
        title: "Transfer to Lyon-Saint Exupéry Airport",
        icon: "bus",
        depAddress: "Lyon City Center",
        arrAddress: "Lyon-Saint Exupéry Airport (LYS)",
        depTime: "15:30",
        description: "Coach transfer to Lyon-Saint Exupéry Airport (Santiago Calatrava train station terminal) for return flights."
      }
    ]
  },
  {
    id: "sec-map",
    type: "map",
    title: "MAP",
    subtitle: "Route Visualizer",
    headline: "Interactive geographical journey spanning Switzerland, Germany, and eastern France.",
    image: "https://maps.googleapis.com/maps/api/staticmap?map_id=default&size=640x640&scale=2&key=AIzaSyCL4cfZ8OSbOuZTauAtszKeBskShf9KcGo&visible=44.81448%2C3.4581&visible=48.27782%2C8.4531&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AA%7C47.5531%2C7.6106&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AB%7C47.5417%2C7.6031&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AC%7C47.6031%2C7.6206&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AD%7C47.6833%2C7.5333&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AE%7C47.7006%2C6.6281&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AF%7C47.2381%2C6.0222&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AG%7C47.2411%2C6.0186&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AH%7C45.8197%2C4.6172&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AI%7C45.3917%2C4.2906&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AJ%7C45.7436%2C4.8256&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AK%7C45.7411%2C4.8156&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AL%7C45.7606%2C4.8581&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AM%7C45.7833%2C4.8522&markers=color%3A0x334155%7Cscale%3A2%7Clabel%3AN%7C45.7603%2C4.8271&signature=eRjosVU78ufh49PQs9d_C0KoszY=",
    locations: [
      { id: "loc-1", text: "Basel, Switzerland" },
      { id: "loc-2", text: "Weil am Rhein, Germany" },
      { id: "loc-3", text: "Ronchamp, France" },
      { id: "loc-4", text: "Besançon, France" },
      { id: "loc-5", text: "Éveux, France" },
      { id: "loc-6", text: "Firminy, France" },
      { id: "loc-7", text: "Lyon, France" }
    ],
    items: []
  },
  {
    id: "sec-pricing",
    type: "pricing",
    title: "PRICING",
    subtitle: "Rates & Inclusions",
    headline: "Transparent architectural journey pricing with expert guidance and premium hotel stays.",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:qR6aySvSK6vE8r2DAAwK,cache:2628000/qR6aySvSK6vE8r2DAAwK",
    priceAmount: 1850,
    currency: "EUR",
    items: []
  },
  {
    id: "sec-about-us",
    type: "aboutUs",
    title: "ABOUT US",
    subtitle: "Artchitectours Guides & Expertise",
    headline: "Founded and directed by architects, Artchitectours has curated educational architectural travel and cultural seminars across 5 continents since 2004.",
    image: "https://cdn.filestackcontent.com/rotate=deg:exif/resize=fit:max,width:1920/quality=v:75/compress/cache=expiry:2628000/fallback=file:6p8tqRNETeGAn3etb0UU,cache:2628000/6p8tqRNETeGAn3etb0UU",
    items: []
  }
]

export default function SharedItineraryPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotion()

  // Data states
  // Data states
  const [loading, setLoading] = useState(true)
  const [doc, setDoc] = useState(null)
  const [connectedTrip, setConnectedTrip] = useState(null)
  const [sections, setSections] = useState([])
  const [title, setTitle] = useState("")
  const [subtitle, setSubtitle] = useState("")
  const [activeSectionId, setActiveSectionId] = useState("")

  // Interactive View Modes & UI states
  const [isMobilePreview, setIsMobilePreview] = useState(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [isBookModalOpen, setIsBookModalOpen] = useState(false)
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [toastMsg, setToastMsg] = useState(null)

  // Booking Form State with Validation & Error Handling
  const [bookingForm, setBookingForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    country: "",
    travelers: 2,
    preferredSchedule: "morning",
    departureDate: "",
    notes: "",
    termsAccepted: false
  })
  const [formErrors, setFormErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [bookingSubmitting, setBookingSubmitting] = useState(false)
  const [bookingSubmitted, setBookingSubmitted] = useState(false)

  // Feedback State
  const [feedbackList, setFeedbackList] = useState([])
  const [newFeedbackText, setNewFeedbackText] = useState("")
  const [newFeedbackName, setNewFeedbackName] = useState("")
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false)

  // Accordion state in "At a glance"
  const [openAccordions, setOpenAccordions] = useState({ "sec-intro": true })
  const [showBackToTop, setShowBackToTop] = useState(false)

  // Refs for scroll spying and nav tracking
  const navContainerRef = useRef(null)
  const simulatorContainerRef = useRef(null)
  const activeSectionIdRef = useRef(activeSectionId)
  useEffect(() => {
    activeSectionIdRef.current = activeSectionId
  }, [activeSectionId])

  // Ensure document and body allow native vertical scrolling for the presentation page
  useEffect(() => {
    const prevHtmlOverflowY = document.documentElement.style.overflowY
    const prevHtmlOverflowX = document.documentElement.style.overflowX
    const prevBodyOverflowY = document.body.style.overflowY
    const prevBodyOverflowX = document.body.style.overflowX
    const prevHtmlHeight = document.documentElement.style.height
    const prevBodyHeight = document.body.style.height
    
    document.documentElement.style.overflowY = "auto"
    document.documentElement.style.overflowX = "hidden"
    document.documentElement.style.height = "auto"
    document.body.style.overflowY = "auto"
    document.body.style.overflowX = "hidden"
    document.body.style.height = "auto"

    const rootEl = document.getElementById("root")
    let prevRootHeight = ""
    let prevRootOverflow = ""
    if (rootEl) {
      prevRootHeight = rootEl.style.height
      prevRootOverflow = rootEl.style.overflow
      rootEl.style.height = "auto"
      rootEl.style.minHeight = "100%"
      rootEl.style.overflow = "visible"
    }

    return () => {
      document.documentElement.style.overflowY = prevHtmlOverflowY
      document.documentElement.style.overflowX = prevHtmlOverflowX
      document.body.style.overflowY = prevBodyOverflowY
      document.body.style.overflowX = prevBodyOverflowX
      document.documentElement.style.height = prevHtmlHeight
      document.body.style.height = prevBodyHeight
      if (rootEl) {
        rootEl.style.height = prevRootHeight
        rootEl.style.overflow = prevRootOverflow
      }
    }
  }, [])

  const showToast = (msg) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 3500)
  }

  // Fetch Itinerary Data
  useEffect(() => {
    let isMounted = true

    const loadData = async () => {
      setLoading(true)
      try {
        let itData = null
        if (id) {
          try {
            itData = await itineraryDocsApi.get(id)
          } catch (e) {
            console.warn("API fetch error, trying local cache", e)
          }
        }

        // Try local storage cache if API returned nothing
        if (!itData && id) {
          try {
            const cached = localStorage.getItem(`artch_itinerary_doc_${id}`) || localStorage.getItem(`artch_itinerary_${id}`)
            if (cached) itData = JSON.parse(cached)
          } catch {}
        }

        if (isMounted) {
          if (itData) {
            setDoc(itData)
            const itTitle = itData.name || itData.title || "Custom Itinerary"
            setTitle(itTitle)

            // If connected to a trip, fetch the trip details and day itineraries for pricing, destination, route, and images
            let trip = null
            let tripDays = []
            if (itData.trip_id) {
              try {
                trip = await tripsApi.get(itData.trip_id)
                if (isMounted) setConnectedTrip(trip)
                try {
                  tripDays = await tripsApi.listItinerary(itData.trip_id)
                } catch {}
              } catch (e) {
                console.warn("Connected trip fetch failed:", e)
              }
            }

            // Extract dynamic sections
            let parsedSections = []
            try {
              if (itData.description) {
                const parsed = JSON.parse(itData.description)
                if (Array.isArray(parsed) && parsed.length > 0) {
                  parsedSections = parsed
                }
              }
            } catch {}

            // Dynamic dates and destination formatting
            const datesStr = (itData.start_date || itData.end_date)
              ? formatDateRange(itData.start_date, itData.end_date)
              : (trip?.dates || trip?.month || "")
            const destStr = itData.destination || trip?.destination || trip?.country || parsedSections[0]?.destination || ""
            const computedSubtitle = destStr && datesStr
              ? `${destStr} / ${datesStr}`
              : (destStr || datesStr || parsedSections[0]?.subtitle || "")
            setSubtitle(computedSubtitle)

            // If trip has days and parsedSections is empty or default template, generate dynamic day sections
            if (tripDays && Array.isArray(tripDays) && tripDays.length > 0) {
              const hasCustomContent = parsedSections.some(s => s.items && s.items.length > 0)
              if (!hasCustomContent) {
                parsedSections = [
                  {
                    id: "sec-intro",
                    type: "title",
                    title: itTitle,
                    subtitle: "Introduction",
                    headline: itData.description && typeof itData.description === "string" && !itData.description.startsWith("[")
                      ? itData.description
                      : (trip?.description || `Welcome to ${itTitle}.`),
                    image: trip?.cover_image || ARCHITECTURAL_IMAGE_PALETTE[0],
                    destination: destStr,
                    items: []
                  },
                  {
                    id: "sec-architectural-tour",
                    type: "overview",
                    title: "ARCHITECTURAL TOUR",
                    subtitle: "Overview & Highlights",
                    headline: trip?.description || `Explore ${destStr || itTitle} with expert architect guides.`,
                    image: ARCHITECTURAL_IMAGE_PALETTE[1],
                    items: []
                  },
                  ...tripDays.map((td, tdIdx) => {
                    let dayImgs = []
                    try {
                      if (td.images) dayImgs = typeof td.images === "string" ? JSON.parse(td.images) : td.images
                    } catch {}
                    const dayImg = (Array.isArray(dayImgs) && dayImgs[0]) || ARCHITECTURAL_IMAGE_PALETTE[(tdIdx + 2) % ARCHITECTURAL_IMAGE_PALETTE.length]

                    return {
                      id: `sec-day${td.day_number || tdIdx + 1}`,
                      type: "content",
                      title: td.title?.toUpperCase().startsWith("DAY") ? td.title : `DAY ${td.day_number || tdIdx + 1} - ${td.title || "EXPLORATION"}`,
                      subtitle: td.overnight_city ? `Overnight in ${td.overnight_city}` : (destStr || `Day ${td.day_number || tdIdx + 1}`),
                      headline: td.title || `Day ${td.day_number || tdIdx + 1} Program`,
                      image: dayImg,
                      items: [
                        {
                          id: `item-${td.id || tdIdx}-act`,
                          type: "activity",
                          title: td.title || "Guided Architecture Tour",
                          description: td.description || "Detailed schedule and site visits."
                        }
                      ]
                    }
                  }),
                  ...(destStr ? [{
                    id: "sec-map",
                    type: "map",
                    title: "MAP",
                    subtitle: "Route Visualizer",
                    headline: `Geographical highlights for ${itTitle}`,
                    locations: [{ id: "loc-1", text: destStr }],
                    image: ARCHITECTURAL_IMAGE_PALETTE[7],
                    items: []
                  }] : []),
                  {
                    id: "sec-pricing",
                    type: "pricing",
                    title: "PRICING",
                    subtitle: "Rates & Inclusions",
                    headline: trip?.description || "Inquire for full custom rates and private architect seminars.",
                    image: ARCHITECTURAL_IMAGE_PALETTE[8],
                    items: []
                  },
                  {
                    id: "sec-about-us",
                    type: "aboutUs",
                    title: "ABOUT US",
                    subtitle: "Artchitectours Guides & Expertise",
                    headline: "Founded and directed by architects, Artchitectours has curated educational architectural travel worldwide since 2004.",
                    image: ARCHITECTURAL_IMAGE_PALETTE[9],
                    items: []
                  }
                ]
              }
            }

            if (parsedSections.length === 0) {
              if (itData.description && typeof itData.description === "string" && itData.description.trim().length > 0 && !itData.description.startsWith("[")) {
                const coverImg = resolveDestinationPhoto(itTitle) || resolveDestinationPhoto(destStr) || trip?.cover_image || ARCHITECTURAL_IMAGE_PALETTE[0]
                parsedSections = [
                  {
                    id: "sec-intro",
                    type: "title",
                    title: itTitle.toUpperCase(),
                    subtitle: computedSubtitle,
                    headline: itData.description,
                    destination: destStr,
                    image: coverImg,
                    items: []
                  },
                  {
                    id: "sec-architectural-tour",
                    type: "overview",
                    title: "ARCHITECTURAL TOUR",
                    subtitle: "Overview & Highlights",
                    headline: `Comprehensive architectural route through ${destStr || itTitle}.`,
                    image: ARCHITECTURAL_IMAGE_PALETTE[1 % ARCHITECTURAL_IMAGE_PALETTE.length],
                    items: []
                  },
                  ...(destStr ? [{
                    id: "sec-map",
                    type: "map",
                    title: "MAP",
                    subtitle: "Route Visualizer",
                    headline: `Geographical highlights for ${itTitle}`,
                    locations: [{ id: "loc-1", text: destStr }],
                    image: ARCHITECTURAL_IMAGE_PALETTE[2 % ARCHITECTURAL_IMAGE_PALETTE.length]
                  }] : []),
                  {
                    id: "sec-pricing",
                    type: "pricing",
                    title: "PRICING",
                    subtitle: "Trip Details",
                    headline: trip?.description || "Inquire for full custom rates and private architect seminars.",
                    image: ARCHITECTURAL_IMAGE_PALETTE[3 % ARCHITECTURAL_IMAGE_PALETTE.length]
                  },
                  {
                    id: "sec-about-us",
                    type: "aboutUs",
                    title: "ABOUT US",
                    subtitle: "Who We Are",
                    headline: "Artchitectours Curatorial Team",
                    image: ARCHITECTURAL_IMAGE_PALETTE[4 % ARCHITECTURAL_IMAGE_PALETTE.length]
                  }
                ]
              } else {
                parsedSections = getDefaultSections(itTitle, destStr)
              }
            }

            // Guarantee every single section has dynamic sanitized title/subtitle and unique distinct image assigned
            parsedSections = parsedSections.map((sec, secIdx) => {
              const isFirst = secIdx === 0 || sec.id === "sec-title" || sec.type === "title"
              let secTitle = sec.title
              if (!secTitle || secTitle === "TITLE" || (isFirst && secTitle.toLowerCase() === "untitled itinerary")) {
                secTitle = itTitle.toUpperCase()
              }
              let secSubtitle = cleanPlaceholder(sec.subtitle)
              if (!secSubtitle || secSubtitle === "Itinerary Cover") {
                secSubtitle = isFirst ? computedSubtitle : (sec.type === "map" ? "Route Visualizer" : (sec.type === "overview" ? "At a Glance" : secSubtitle))
              }
              let secHeadline = cleanPlaceholder(sec.headline)
              if (!secHeadline || secHeadline === "Welcome to your epic journey") {
                secHeadline = isFirst
                  ? `Welcome to your curated architectural journey for ${itTitle}. Featuring specialized architect guidance, landmark explorations, and exclusive access.`
                  : ""
              }

              const secImg = getSectionImage(sec, secIdx, parsedSections.length, trip, itTitle, destStr)

              return {
                ...sec,
                title: secTitle,
                subtitle: secSubtitle,
                headline: secHeadline,
                image: secImg
              }
            })

            setSections(parsedSections)

            if (itData.feedback_data) {
              try {
                const fb = typeof itData.feedback_data === "string" ? JSON.parse(itData.feedback_data) : itData.feedback_data
                if (Array.isArray(fb)) setFeedbackList(fb)
              } catch {}
            }
          } else {
            // Dynamic default presentation
            const defaultSecs = getDefaultSections("Architectural Itinerary", "Global")
            setSections(defaultSecs)
            setTitle("Architectural Itinerary")
            setSubtitle("Curated Architecture Tour")
          }
        }
      } catch (err) {
        console.error("Failed to load shared itinerary", err)
        if (isMounted) {
          const defaultSecs = getDefaultSections("Architectural Itinerary", "Global")
          setSections(defaultSecs)
          setTitle("Architectural Itinerary")
          setSubtitle("Curated Architecture Tour")
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadData()
    return () => { isMounted = false }
  }, [id])

  // Set default active section
  useEffect(() => {
    if (sections.length > 0 && !activeSectionId) {
      setActiveSectionId(sections[0].id)
    }
  }, [sections, activeSectionId])

  // ScrollSpy listener to sync active section with top nav and smooth indicator
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = isMobilePreview 
        ? (simulatorContainerRef.current?.scrollTop || 0)
        : (window.scrollY || document.documentElement.scrollTop || 0)

      setShowBackToTop(scrollY > 280)

      const scrollPos = scrollY + 140
      let currentId = sections[0]?.id

      for (const sec of sections) {
        const el = document.getElementById('sec-content-' + sec.id) || document.getElementById(sec.id)
        if (el) {
          const top = isMobilePreview ? el.offsetTop : (el.getBoundingClientRect().top + (window.scrollY || document.documentElement.scrollTop || 0))
          const height = el.offsetHeight
          if (scrollPos >= top && scrollPos < top + height) {
            currentId = sec.id
            break
          } else if (scrollPos >= top) {
            currentId = sec.id
          }
        }
      }

      if (currentId && currentId !== activeSectionIdRef.current) {
        activeSectionIdRef.current = currentId
        setActiveSectionId(currentId)

        // Center active tab in top nav
        const tabEl = document.getElementById(`nav-tab-${currentId}`)
        if (tabEl && navContainerRef.current) {
          const nav = navContainerRef.current
          const tabLeft = tabEl.offsetLeft
          const tabWidth = tabEl.offsetWidth
          const navWidth = nav.offsetWidth
          nav.scrollTo({
            left: tabLeft - navWidth / 2 + tabWidth / 2,
            behavior: "smooth"
          })
        }
      }
    }

    if (isMobilePreview && simulatorContainerRef.current) {
      const container = simulatorContainerRef.current
      container.addEventListener("scroll", handleScroll, { passive: true })
      return () => container.removeEventListener("scroll", handleScroll)
    } else {
      window.addEventListener("scroll", handleScroll, { passive: true })
      return () => window.removeEventListener("scroll", handleScroll)
    }
  }, [sections, isMobilePreview])

  // Smooth scroll to a section on click
  const scrollToSection = (secId) => {
    setActiveSectionId(secId)
    activeSectionIdRef.current = secId
    if (sections[0]?.id === secId) {
      if (isMobilePreview && simulatorContainerRef.current) {
        simulatorContainerRef.current.scrollTo({ top: 0, behavior: "smooth" })
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
      return
    }
    const el = document.getElementById('sec-content-' + secId) || document.getElementById(secId)
    if (el) {
      if (isMobilePreview && simulatorContainerRef.current) {
        simulatorContainerRef.current.scrollTo({
          top: el.offsetTop - 10,
          behavior: "smooth"
        })
      } else {
        const yOffset = -52 // Account for sticky 52px top header
        const currentY = window.scrollY || document.documentElement.scrollTop || 0
        const y = Math.max(0, el.getBoundingClientRect().top + currentY + yOffset)
        window.scrollTo({ top: y, behavior: "smooth" })
      }
    }
  }

  // Format share URL
  const shareUrl = typeof window !== "undefined" ? window.location.href.split("#")[0] : ""

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      showToast("Link copied to clipboard!")
      setTimeout(() => setCopiedLink(false), 2500)
    } catch {
      showToast("Link copied!")
    }
  }

  // Submit Booking Form with comprehensive validation and actual email dispatching
  const handleBookingSubmit = async (e) => {
    e.preventDefault()

    // 1. Validation checks
    const errors = {}
    if (!bookingForm.fullName || bookingForm.fullName.trim().length < 2) {
      errors.fullName = "Please enter your full name."
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!bookingForm.email || !emailRegex.test(bookingForm.email.trim())) {
      errors.email = "Please enter a valid email address."
    }
    if (!bookingForm.phone || bookingForm.phone.trim().length < 6) {
      errors.phone = "Please provide a valid contact phone number."
    }
    if (!bookingForm.country || !bookingForm.country.trim()) {
      errors.country = "Please enter your country of origin or residence."
    }
    if (!bookingForm.travelers || Number(bookingForm.travelers) < 1) {
      errors.travelers = "Group size must be at least 1 person."
    }
    if (!bookingForm.termsAccepted) {
      errors.termsAccepted = "Please confirm that you agree to be contacted regarding this booking."
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setFormErrors({})
    setSubmitError(null)
    setBookingSubmitting(true)

    try {
      const parts = bookingForm.fullName.trim().split(/\s+/)
      const firstName = parts[0] || "Traveler"
      const lastName = parts.slice(1).join(" ") || ""

      const inquiryPayload = {
        name: bookingForm.fullName.trim(),
        fullName: bookingForm.fullName.trim(),
        firstName,
        lastName,
        email: bookingForm.email.trim(),
        phone: bookingForm.phone.trim(),
        country: bookingForm.country.trim(),
        destination: title,
        inquiryType: "Itinerary Booking",
        groupSize: Number(bookingForm.travelers) || 1,
        travelers: Number(bookingForm.travelers) || 1,
        date: bookingForm.departureDate || null,
        message: `Itinerary Booking Request for "${title}".\nTravelers: ${bookingForm.travelers}\nPreferred Schedule: ${bookingForm.preferredSchedule}\nCountry of Origin: ${bookingForm.country}\nPreferred Date: ${formatDate(bookingForm.departureDate, 'Flexible')}\nSpecial Requests: ${bookingForm.notes || 'None'}\nShared Itinerary URL: ${window.location.href}`,
        subscribeNewsletter: false
      }

      // Send to inquiries endpoint which triggers transactional emails to both client and admin
      await inquiriesApi.create(inquiryPayload)

      setBookingSubmitted(true)
      showToast("Booking request sent! A confirmation email has been dispatched to your inbox.")
    } catch (err) {
      console.error("Booking submission error:", err)
      setSubmitError(err.message || "Failed to submit booking inquiry. Please check your network connection and try again.")
    } finally {
      setBookingSubmitting(false)
    }
  }

  // Submit Feedback / Revision Comments
  const handleFeedbackSubmit = async (e) => {
    e.preventDefault()
    if (!newFeedbackText.trim()) return
    setFeedbackSubmitting(true)
    try {
      const entry = {
        id: "fb-" + Date.now(),
        author: newFeedbackName.trim() || "Client Traveler",
        role: "Client",
        text: newFeedbackText.trim(),
        date: new Date().toISOString()
      }
      const updated = [entry, ...feedbackList]
      setFeedbackList(updated)
      setNewFeedbackText("")
      if (id) {
        try {
          await itineraryDocsApi.feedback(id, entry)
        } catch {
          await itineraryDocsApi.update(id, { feedback_data: JSON.stringify(updated) }).catch(() => {})
        }
      }
      showToast("Thank you for your feedback!")
    } catch (err) {
      console.error("Feedback error:", err)
    } finally {
      setFeedbackSubmitting(false)
    }
  }

  const toggleAccordion = (key) => {
    setOpenAccordions(prev => ({ ...prev, [key]: !prev[key] }))
  }

  if (loading) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#FAFBFD", fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div style={{ width: 44, height: 44, border: "3px solid #E2E8F0", borderTopColor: "#111827", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
          <p style={{ color: "#475569", fontWeight: 600, fontSize: "0.9rem", margin: 0 }}>Loading Itinerary Presentation…</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  return (
    <div style={{ minHeight: "100vh", width: "100%", background: "#FFFFFF", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            style={{
              position: "fixed",
              top: 70,
              left: "50%",
              transform: "translateX(-50%)",
              background: "#111827",
              color: "#fff",
              padding: "10px 22px",
              borderRadius: 30,
              fontSize: "0.85rem",
              fontWeight: 600,
              zIndex: 9999,
              boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}
          >
            <CheckCircle2 size={16} color="#10B981" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── STICKY TOP NAVIGATION BAR (Matching WeTravel Reference) ── */}
      <header 
        style={{
          height: 52,
          background: "#FFFFFF",
          borderBottom: "1px solid #E5E7EB",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 20px",
          position: "sticky",
          top: 0,
          zIndex: 60
        }}
      >
        {/* Left: Brand Logo Badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          <div 
            onClick={() => navigate("/")}
            title="Artchitectours"
            style={{
              background: "#111827",
              color: "#fff",
              padding: "5px 10px",
              borderRadius: 4,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              height: 32,
              boxSizing: "border-box"
            }}
          >
            <Logo inverted={true} height={20} showText={true} />
          </div>
        </div>

        {/* Center: Horizontal Scrollable Section Tabs with Active Underline */}
        <nav
          ref={navContainerRef}
          className="tab-strip-fade"
          style={{
            flex: 1,
            minWidth: 0,
            overflowX: "auto",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            display: "flex",
            alignItems: "center",
            height: "100%",
            margin: "0 20px",
            paddingRight: 40,
            whiteSpace: "nowrap"
          }}
        >
          <style dangerouslySetInnerHTML={{__html: `nav::-webkit-scrollbar { display: none; }`}} />
          <div style={{ display: "flex", height: "100%", alignItems: "center", position: "relative" }}>
            {sections.map(sec => {
              const isActive = sec.id === activeSectionId
              return (
                <button
                  key={sec.id}
                  id={`nav-tab-${sec.id}`}
                  onClick={() => scrollToSection(sec.id)}
                  style={{
                    height: "100%",
                    padding: "0 16px",
                    background: "none",
                    border: "none",
                    color: isActive ? "#111827" : "#6B7280",
                    fontWeight: isActive ? 700 : 500,
                    fontSize: "0.72rem",
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    whiteSpace: "nowrap",
                    position: "relative",
                    transition: "color 0.15s ease",
                    outline: "none"
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = "#111827" }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = "#6B7280" }}
                >
                  <span>{(sec.title && sec.title !== "TITLE") ? sec.title : title.toUpperCase()}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      style={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: 2.5,
                        background: "#111827",
                        borderRadius: "2px 2px 0 0"
                      }}
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </nav>

        {/* Right: Action Utilities & Book Now CTA */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          
          {/* Admin shortcut if logged in */}
          {isAdmin() && (
            <button
              onClick={() => navigate(id ? `/i/editor/itenary/${id}` : "/itineraries")}
              title="Return to Admin Itinerary Editor"
              style={{
                height: 32,
                padding: "0 10px",
                borderRadius: 6,
                border: "1px solid #CBD5E1",
                background: "#F8FAFC",
                color: "#1E293B",
                fontSize: "0.75rem",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5
              }}
            >
              <User size={13} />
              <span className="hidden sm:inline">Admin Portal</span>
            </button>
          )}

          {/* Device Simulator Toggle (Desktop only) */}
          <button
            onClick={() => setIsMobilePreview(prev => !prev)}
            title={isMobilePreview ? "Switch to Desktop View" : "Simulate Mobile Screen"}
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: isMobilePreview ? "1.5px solid #2563EB" : "1px solid #E5E7EB",
              background: isMobilePreview ? "#EFF6FF" : "#fff",
              color: isMobilePreview ? "#2563EB" : "#4B5563",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer"
            }}
          >
            <Smartphone size={16} />
          </button>

          {/* Export / Print */}
          <button
            onClick={() => {
              generateAndDownloadBrochurePdf({
                itinerary: doc || { name: title },
                sections: sections || [],
                version: "full",
                shareUrl: window.location.href,
                connectedTrip: connectedTrip
              })
            }}
            title="Download PDF Brochure"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: "1px solid #E5E7EB",
              background: "#fff",
              color: "#4B5563",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer"
            }}
          >
            <Printer size={16} />
          </button>

          {/* Share */}
          <button
            onClick={() => setIsShareModalOpen(true)}
            title="Share Itinerary"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: "1px solid #E5E7EB",
              background: "#fff",
              color: "#4B5563",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer"
            }}
          >
            <Share2 size={16} />
          </button>

          {/* Feedback */}
          <button
            onClick={() => setIsFeedbackModalOpen(true)}
            title="Questions & Notes"
            style={{
              width: 34,
              height: 34,
              borderRadius: 6,
              border: "1px solid #E5E7EB",
              background: "#fff",
              color: "#4B5563",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              position: "relative"
            }}
          >
            <MessageSquare size={16} />
            {feedbackList.length > 0 && (
              <span style={{ position: "absolute", top: -3, right: -3, background: "#F97316", color: "#fff", width: 15, height: 15, borderRadius: "50%", fontSize: "0.62rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {feedbackList.length}
              </span>
            )}
          </button>

          {/* Book Now Button */}
          <button
            onClick={() => {
              setSubmitError(null)
              setFormErrors({})
              setIsBookModalOpen(true)
            }}
            style={{
              height: 34,
              padding: "0 18px",
              background: "#111827",
              color: "#FFFFFF",
              border: "none",
              borderRadius: 6,
              fontWeight: 700,
              fontSize: "0.80rem",
              letterSpacing: "0.02em",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              transition: "background 0.15s"
            }}
            onMouseEnter={e => e.currentTarget.style.background = "#1F2937"}
            onMouseLeave={e => e.currentTarget.style.background = "#111827"}
          >
            Book Now
          </button>
        </div>
      </header>

      {/* ── MAIN WORKSPACE CONTAINER ── */}
      <div 
        style={isMobilePreview ? {
          maxWidth: 430,
          margin: "24px auto 48px",
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
          borderRadius: 28,
          border: "8px solid #1F2937",
          overflow: "hidden",
          background: "#fff",
          height: "85vh"
        } : { width: "100%" }}
      >
        <div 
          ref={isMobilePreview ? simulatorContainerRef : null}
          style={isMobilePreview ? { height: "100%", overflowY: "auto" } : { width: "100%", fontSize: 0, position: "relative" }}
        >

          {/* ── SECTIONS STREAM: SYNCHRONIZED SPLIT SCREEN (WeTravel Architecture) ── */}
          {(() => {
            const hasOverviewSection = sections.some(s => s.type === "overview" || s.id === "sec-architectural-tour")

            return sections.map((sec, secIdx) => {
              const isIntro = secIdx === 0 || sec.type === "title"
              const isOverview = sec.type === "overview" || sec.id === "sec-architectural-tour"
              const isSimulatedMobile = isMobilePreview

              return (
                <React.Fragment key={sec.id}>
                  {/* Invisible anchor for top nav & scrollspy positioning */}
                  <div id={sec.id} style={{ display: "block", position: "relative", top: -52, height: 0, pointerEvents: "none" }} />

                  <div
                    id={'sec-container-' + sec.id}
                    className={isSimulatedMobile ? "w-full flex flex-col" : "block md:contents"}
                    style={isSimulatedMobile ? { display: "flex", flexDirection: "column", width: "100%" } : { display: "contents" }}
                  >
                    {/* ── DESKTOP LEFT COLUMN: 50% STICKY IMAGE WITH TEXT OVERLAY & WE-TRAVEL SLIDING TRANSITION ── */}
                    {!isSimulatedMobile && (
                      <div
                        className="hidden md:inline-flex"
                        style={{
                          width: "50%",
                          height: "calc(100vh - 52px)",
                          position: "sticky",
                          top: 52,
                          left: 0,
                          zIndex: 10 + secIdx,
                          verticalAlign: "top",
                          overflow: "hidden",
                          background: "#0F172A",
                          flexShrink: 0,
                          pointerEvents: "none",
                          fontSize: "initial",
                          boxSizing: "border-box"
                        }}
                      >
                        <motion.div
                          style={{ width: "100%", height: "100%", position: "relative" }}
                          initial={prefersReducedMotion ? false : { scale: 1.05, opacity: 0.9 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ amount: 0.2 }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <img
                            src={sec.image || getSectionImage(sec, secIdx, sections.length, connectedTrip, title, subtitle)}
                            alt={(sec.title && sec.title !== "TITLE") ? sec.title : title}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              objectPosition: "center",
                              display: "block"
                            }}
                            onError={(e) => { e.currentTarget.src = ARCHITECTURAL_IMAGE_PALETTE[secIdx % ARCHITECTURAL_IMAGE_PALETTE.length] || "/destinations/hero-architecture.jpg" }}
                          />

                          {/* Gradient Overlay Scrim matching WeTravel Reference */}
                          <div
                            style={{
                              position: "absolute",
                              inset: 0,
                              background: "linear-gradient(182deg, rgba(14,14,14,0.40) 0%, rgba(14,14,14,0.28) 12%, rgba(14,14,14,0.16) 24%, rgba(14,14,14,0.07) 34%, rgba(14,14,14,0.03) 42%, rgba(14,14,14,0.015) 55%, rgba(14,14,14,0.01) 100%)",
                              pointerEvents: "none"
                            }}
                          />
                        </motion.div>

                        {/* Top-Left Section Text Overlay (Matching WeTravel Reference) */}
                        <motion.div
                          style={{
                            position: "absolute",
                            top: 40,
                            left: 48,
                            right: 48,
                            color: "#fff",
                            zIndex: 10
                          }}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ amount: 0.2 }}
                          transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
                        >
                          <h2
                            style={{
                              fontSize: "clamp(1.6rem, 2.8vw, 2.4rem)",
                              fontWeight: 300,
                              letterSpacing: "0.02em",
                              textTransform: "uppercase",
                              margin: "0 0 8px",
                              textShadow: "1px 1px 10px rgba(0,0,0,0.4)",
                              lineHeight: 1.2
                            }}
                          >
                            {(sec.title && sec.title !== "TITLE") ? sec.title : title.toUpperCase()}
                          </h2>
                          {(sec.subtitle || subtitle) && (
                            <div
                              style={{
                                fontSize: "1rem",
                                fontWeight: 500,
                                color: "rgba(255,255,255,0.92)",
                                textShadow: "0 1px 6px rgba(0,0,0,0.45)"
                              }}
                            >
                              {sec.subtitle && sec.subtitle !== "Itinerary Cover" ? sec.subtitle : subtitle}
                            </div>
                          )}
                        </motion.div>
                      </div>
                    )}

                    {/* ── RIGHT COLUMN: NARRATIVE, ITEMS, ACCORDION & MAP (50% on Desktop / 100% on Mobile) ── */}
                    <div
                      id={'sec-content-' + sec.id}
                      className={isSimulatedMobile ? "w-full" : "w-full md:w-1/2 md:inline-flex md:flex-col"}
                      style={{
                        width: isSimulatedMobile ? "100%" : undefined,
                        verticalAlign: "top",
                        fontSize: "initial",
                        padding: isSimulatedMobile ? "24px 20px 48px" : "48px 48px 80px",
                        background: "#FFFFFF",
                        boxSizing: "border-box",
                        minHeight: isSimulatedMobile ? "auto" : "calc(100vh - 52px)",
                        borderBottom: "1px solid #F1F5F9"
                      }}
                    >

                    {/* Mobile section hero banner (shown on mobile viewport or simulator) */}
                    {(isSimulatedMobile || typeof window !== "undefined") && (
                      <div 
                        className={isSimulatedMobile ? "block" : "block md:hidden"} 
                        style={{ marginBottom: 24, borderRadius: 12, overflow: "hidden", position: "relative", height: 220, background: "#0F172A" }}
                      >
                        <img 
                          src={sec.image || getSectionImage(sec, secIdx, sections.length, connectedTrip, title, subtitle)} 
                          alt={(sec.title && sec.title !== "TITLE") ? sec.title : title}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                          onError={e => { e.currentTarget.src = ARCHITECTURAL_IMAGE_PALETTE[secIdx % ARCHITECTURAL_IMAGE_PALETTE.length] || "/destinations/hero-architecture.jpg" }}
                        />
                        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.8) 100%)" }} />
                        <div style={{ position: "absolute", bottom: 18, left: 18, right: 18, color: "#fff" }}>
                          <div style={{ fontSize: "0.75rem", fontWeight: 600, opacity: 0.85, textTransform: "uppercase" }}>
                            {sec.subtitle && sec.subtitle !== "Itinerary Cover" ? sec.subtitle : subtitle}
                          </div>
                          <h2 style={{ fontSize: "1.3rem", fontWeight: 700, margin: "2px 0 0", textTransform: "uppercase" }}>
                            {(sec.title && sec.title !== "TITLE") ? sec.title : title.toUpperCase()}
                          </h2>
                        </div>
                      </div>
                    )}

                    {/* ── SECTION CONTENT BODY: INTRO ── */}
                    {isIntro ? (
                      <div>
                        {/* Top Location / Dates Breadcrumb */}
                        {(sec.destination || subtitle) && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.4 }}
                            style={{ fontSize: "0.85rem", color: "#2563EB", fontWeight: 600, marginBottom: 12 }}
                          >
                            {sec.destination || subtitle}
                          </motion.div>
                        )}

                        {/* Main Title with compass / check badge */}
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.5, delay: 0.08 }}
                          style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 20 }}
                        >
                          <div style={{ width: 22, height: 22, borderRadius: "50%", border: "1.5px solid #111827", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 4 }}>
                            <Check size={13} strokeWidth={2.5} color="#111827" />
                          </div>
                          <h1 style={{ fontSize: "1.55rem", fontWeight: 700, color: "#111827", margin: 0, lineHeight: 1.3 }}>
                            {title}
                          </h1>
                        </motion.div>

                        {/* Narrative paragraphs */}
                        {sec.headline && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: 0.15 }}
                            style={{ fontSize: "0.88rem", lineHeight: 1.65, color: "#4B5563", marginBottom: 28, whiteSpace: "pre-line" }}
                          >
                            {renderFormattedText(sec.headline)}
                          </motion.div>
                        )}

                        {/* Architectural sketch or illustration */}
                        {sec.illustrationImage && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                            style={{ margin: "24px 0 32px", borderRadius: 10, overflow: "hidden", border: "1px solid #E5E7EB", background: "#FFFFFF", padding: 16 }}
                          >
                            <img 
                              src={sec.illustrationImage} 
                              alt="Architectural Sketch" 
                              style={{ width: "100%", maxHeight: 360, objectFit: "contain", display: "block", margin: "0 auto", background: "#fff" }} 
                              onError={e => { e.currentTarget.style.display = "none" }}
                            />
                          </motion.div>
                        )}

                        {/* Fallback "At a glance" if no dedicated overview section exists */}
                        {!hasOverviewSection && (
                          <motion.div
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.1 }}
                            transition={{ duration: 0.5 }}
                            style={{ margin: "32px 0", background: "#FFFFFF", borderRadius: 12, border: "1px solid #E5E7EB", padding: "24px 26px" }}
                          >
                            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#111827", margin: "0 0 16px 0" }}>
                              At a glance
                            </h3>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                              {sections.map((sItem) => {
                                const isOpen = openAccordions[sItem.id]
                                return (
                                  <div key={sItem.id} style={{ borderBottom: "1px solid #F3F4F6", padding: "12px 0" }}>
                                    <div 
                                      onClick={() => toggleAccordion(sItem.id)}
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        cursor: "pointer",
                                        fontSize: "0.88rem",
                                        fontWeight: 600,
                                        color: sItem.id === activeSectionId ? "#2563EB" : "#374151",
                                        userSelect: "none"
                                      }}
                                    >
                                      <span>{sItem.title}</span>
                                      <ChevronDown 
                                        size={16} 
                                        style={{ 
                                          transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", 
                                          transition: prefersReducedMotion ? "none" : "transform 0.2s",
                                          color: "#9CA3AF"
                                        }} 
                                      />
                                    </div>
                                    <AnimatePresence>
                                      {isOpen && (
                                        <motion.div
                                          initial={{ opacity: 0, height: 0 }}
                                          animate={{ opacity: 1, height: "auto" }}
                                          exit={{ opacity: 0, height: 0 }}
                                          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                                          style={{ overflow: "hidden", marginTop: 8 }}
                                        >
                                          <p style={{ margin: "0 0 6px 0", fontSize: "0.82rem", color: "#6B7280", lineHeight: 1.5 }}>
                                            {sItem.headline || sItem.subtitle || "Complete itinerary details and scheduled visits."}
                                          </p>
                                          <div 
                                            onClick={(e) => {
                                              e.stopPropagation()
                                              scrollToSection(sItem.id)
                                            }}
                                            style={{ fontSize: "0.78rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
                                          >
                                            <span>View section details</span>
                                            <ArrowUpRight size={13} />
                                          </div>
                                        </motion.div>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                )
                              })}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    ) : isOverview ? (
                      /* ── SECTION CONTENT BODY: OVERVIEW & "AT A GLANCE" (Matching WeTravel Reference) ── */
                      <div>
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.45 }}
                          style={{ marginBottom: 24 }}
                        >
                          <div style={{ fontSize: "0.80rem", color: "#2563EB", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 6 }}>
                            {sec.subtitle || "Overview & Highlights"}
                          </div>
                          <h2 style={{ fontSize: "1.45rem", fontWeight: 700, color: "#111827", margin: "0 0 10px 0", lineHeight: 1.3 }}>
                            {(sec.headline && sec.headline !== "Enter headline") ? sec.headline : ((sec.title && sec.title !== "TITLE") ? sec.title : title)}
                          </h2>
                        </motion.div>

                        {/* Interactive "At a glance" Accordion */}
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{ duration: 0.5, delay: 0.1 }}
                          style={{ margin: "16px 0 32px", background: "#FFFFFF", borderRadius: 12, border: "1px solid #E5E7EB", padding: "24px 26px" }}
                        >
                          <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#111827", margin: "0 0 16px 0" }}>
                            At a glance
                          </h3>

                          <div style={{ display: "flex", flexDirection: "column" }}>
                            {sections.map((sItem, sIdx) => {
                              const isOpen = openAccordions[sItem.id]
                              return (
                                <motion.div
                                  key={sItem.id}
                                  initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                                  whileInView={{ opacity: 1, x: 0 }}
                                  viewport={{ once: true }}
                                  transition={{ duration: 0.35, delay: sIdx * 0.04 }}
                                  style={{ borderBottom: "1px solid #F3F4F6", padding: "12px 0" }}
                                >
                                  <div 
                                    onClick={() => toggleAccordion(sItem.id)}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      cursor: "pointer",
                                      fontSize: "0.88rem",
                                      fontWeight: 600,
                                      color: sItem.id === activeSectionId ? "#2563EB" : "#374151",
                                      userSelect: "none"
                                    }}
                                  >
                                    <span>{sItem.title}</span>
                                    <ChevronDown 
                                      size={16} 
                                      style={{ 
                                        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", 
                                        transition: prefersReducedMotion ? "none" : "transform 0.2s",
                                        color: "#9CA3AF"
                                      }} 
                                    />
                                  </div>

                                  {/* Accordion expanded preview */}
                                  <AnimatePresence>
                                    {isOpen && (
                                      <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                                        style={{ overflow: "hidden", marginTop: 8 }}
                                      >
                                        <p style={{ margin: "0 0 6px 0", fontSize: "0.82rem", color: "#6B7280", lineHeight: 1.5 }}>
                                          {sItem.headline || sItem.subtitle || "Complete itinerary details and scheduled visits."}
                                        </p>
                                        {sItem.items && sItem.items.length > 0 && (
                                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6, marginBottom: 8 }}>
                                            {sItem.items.map((it, idx) => (
                                              <span key={idx} style={{ fontSize: "0.75rem", padding: "3px 8px", background: "#F3F4F6", borderRadius: 4, color: "#4B5563" }}>
                                                {it.title}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                        <div 
                                          onClick={(e) => {
                                            e.stopPropagation()
                                            scrollToSection(sItem.id)
                                          }}
                                          style={{ fontSize: "0.78rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4 }}
                                        >
                                          <span>View section details</span>
                                          <ArrowUpRight size={13} />
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </motion.div>
                              )
                            })}

                            {/* Quick Jump Links */}
                            <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 14 }}>
                              {sections.some(s => s.type === "map") && (
                                <div 
                                  onClick={() => scrollToSection(sections.find(s => s.type === "map")?.id || "sec-map")}
                                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.88rem", fontWeight: 600, color: "#4B5563", cursor: "pointer" }}
                                >
                                  <span>Map</span>
                                  <ChevronRight size={15} color="#9CA3AF" />
                                </div>
                              )}
                              {sections.some(s => s.type === "whatsIncluded") && (
                                <div 
                                  onClick={() => scrollToSection(sections.find(s => s.type === "whatsIncluded")?.id || "sec-whats-included")}
                                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.88rem", fontWeight: 600, color: "#4B5563", cursor: "pointer" }}
                                >
                                  <span>What's Included</span>
                                  <ChevronRight size={15} color="#9CA3AF" />
                                </div>
                              )}
                              {sections.some(s => s.type === "pricing") && (
                                <div 
                                  onClick={() => scrollToSection(sections.find(s => s.type === "pricing")?.id || "sec-pricing")}
                                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.88rem", fontWeight: 600, color: "#4B5563", cursor: "pointer" }}
                                >
                                  <span>Pricing</span>
                                  <ChevronRight size={15} color="#9CA3AF" />
                                </div>
                              )}
                              {sections.some(s => s.type === "aboutUs") && (
                                <div 
                                  onClick={() => scrollToSection(sections.find(s => s.type === "aboutUs")?.id || "sec-about-us")}
                                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.88rem", fontWeight: 600, color: "#4B5563", cursor: "pointer" }}
                                >
                                  <span>About Us</span>
                                  <ChevronRight size={15} color="#9CA3AF" />
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    ) : (
                      /* ── SUBSEQUENT SECTION HEADER ── */
                      <motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.45 }}
                        style={{ marginBottom: 24 }}
                      >
                        {sec.subtitle && (
                          <div style={{ fontSize: "0.80rem", color: "#2563EB", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 6 }}>
                            {sec.subtitle}
                          </div>
                        )}
                        {sec.type === "map" ? (
                          /* Map block (client 2.10): Title, Subtitle and Headline are all shown. */
                          <>
                            <h2 data-testid="map-section-title" style={{ fontSize: "1.35rem", fontWeight: 700, color: "#111827", margin: "0 0 10px 0", lineHeight: 1.3, textTransform: "uppercase" }}>
                              {(sec.title && sec.title !== "TITLE") ? sec.title : title}
                            </h2>
                            {sec.headline && (
                              <p data-testid="map-section-headline" style={{ fontSize: "0.92rem", color: "#4B5563", margin: 0, lineHeight: 1.6, ...descriptionStyle }}>
                                {renderFormattedText(sec.headline)}
                              </p>
                            )}
                          </>
                        ) : (
                          <h2 style={{ fontSize: "1.35rem", fontWeight: 700, color: "#111827", margin: "0 0 10px 0", lineHeight: 1.3 }}>
                            {sec.headline ? renderFormattedText(sec.headline) : ((sec.title && sec.title !== "TITLE") ? sec.title : title)}
                          </h2>
                        )}
                      </motion.div>
                    )}

                    {/* ── MAP VIEW SECTION ── */}
                    {sec.type === "map" && (
                      <motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.98 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.55 }}
                        style={{ margin: "20px 0 32px" }}
                      >
                        <RouteMapVisualizer
                          locations={
                            (sec.locations && sec.locations.length > 0)
                              ? sec.locations
                              : (connectedTrip?.destination
                                  ? [{ id: "loc-1", text: connectedTrip.destination }]
                                  : (doc?.destination
                                      ? [{ id: "loc-1", text: doc.destination }]
                                      : (title && title.toLowerCase() !== "untitled itinerary"
                                          ? [{ id: "loc-1", text: title }]
                                          : [
                                              { id: "1", text: "Paris, France" },
                                              { id: "2", text: "Barcelona, Spain" }
                                            ])))
                          }
                          zoom={sec.mapZoom}
                          height={380}
                        />
                      </motion.div>
                    )}

                    {/* ── WHAT'S INCLUDED & EXCLUDED SECTION ── */}
                    {sec.type === "whatsIncluded" && (() => {
                      const inclusions = (Array.isArray(sec.inclusions) && sec.inclusions.length > 0)
                        ? sec.inclusions.map(i => typeof i === "string" ? i : i.text).filter(Boolean)
                        : (connectedTrip?.includes
                            ? (Array.isArray(connectedTrip.includes) ? connectedTrip.includes : connectedTrip.includes.split("\n").map(s => s.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean))
                            : [
                                "Accommodation on a Bed & Breakfast basis",
                                "Private transfers throughout the architectural route",
                                "Architectural expert guidance & master seminars",
                                "Museum and iconic foundation entry tickets"
                              ])
                      const exclusions = (Array.isArray(sec.exclusions) && sec.exclusions.length > 0)
                        ? sec.exclusions.map(i => typeof i === "string" ? i : i.text).filter(Boolean)
                        : (connectedTrip?.excludes
                            ? (Array.isArray(connectedTrip.excludes) ? connectedTrip.excludes : connectedTrip.excludes.split("\n").map(s => s.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean))
                            : [
                                "International flights to and from starting point",
                                "Comprehensive travel & health insurance",
                                "Meals not specified in the program schedule",
                                "Personal incidental expenses"
                              ])

                      return (
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{ duration: 0.5 }}
                          style={{ margin: "20px 0 32px", display: "grid", gridTemplateColumns: isSimulatedMobile ? "1fr" : "1fr 1fr", gap: 20 }}
                        >
                          {/* What's Included Card */}
                          <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 12, padding: "22px 20px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#DCFCE7", color: "#16A34A", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <CheckCircle2 size={16} />
                              </div>
                              <h4 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#166534" }}>
                                What's Included
                              </h4>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                              {inclusions.map((text, idx) => (
                                <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.84rem", color: "#14532D", lineHeight: 1.5 }}>
                                  <Check size={15} color="#16A34A" style={{ marginTop: 2, flexShrink: 0 }} />
                                  <span>{text}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* What's Not Included Card */}
                          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 12, padding: "22px 20px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#F1F5F9", color: "#64748B", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <XCircle size={16} />
                              </div>
                              <h4 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#334155" }}>
                                What's Excluded
                              </h4>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                              {exclusions.map((text, idx) => (
                                <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.84rem", color: "#475569", lineHeight: 1.5 }}>
                                  <X size={15} color="#94A3B8" style={{ marginTop: 2, flexShrink: 0 }} />
                                  <span>{text}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )
                    })()}

                    {/* ── PRICING SECTION ── */}
                    {sec.type === "pricing" && (() => {
                      const CURRENCY_SYMBOLS = { EUR: "€", USD: "$", GBP: "£", JPY: "¥", CHF: "CHF " }
                      const curCode = doc?.currency || connectedTrip?.currency || "EUR"
                      const curSymbol = CURRENCY_SYMBOLS[curCode] || (curCode + " ")
                      const packages = connectedTrip?.packages || []
                      const priceAmount = sec.priceAmount || (connectedTrip?.price ? parseFloat(String(connectedTrip.price).replace(/[^0-9.]/g, '')) : 1850)

                      return (
                        <motion.div
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{ duration: 0.5 }}
                          style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 12, padding: 24, margin: "20px 0" }}
                        >
                          {packages.length > 0 ? (
                            <div>
                              <div style={{ marginBottom: 16 }}>
                                <div style={{ fontSize: "0.78rem", color: "#64748B", fontWeight: 600, textTransform: "uppercase" }}>Available Packages & Options</div>
                                <h3 style={{ margin: "4px 0 0", fontSize: "1.2rem", fontWeight: 700, color: "#0F172A" }}>Choose Your Package</h3>
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                {packages.map((pkg, pIdx) => (
                                  <div key={pkg.id || pIdx} style={{ background: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: 10, padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                                    <div>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <h4 style={{ margin: 0, fontSize: "1.02rem", fontWeight: 700, color: "#0F172A" }}>{pkg.name}</h4>
                                        {pkg.type && (
                                          <span style={{ fontSize: "0.72rem", background: "#EFF6FF", color: "#2563EB", padding: "2px 8px", borderRadius: 4, fontWeight: 600 }}>
                                            {pkg.type}
                                          </span>
                                        )}
                                      </div>
                                      {pkg.description && (
                                        <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#64748B", lineHeight: 1.5 }}>
                                          {pkg.description}
                                        </p>
                                      )}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                                      <div style={{ textAlign: "right" }}>
                                        <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0F172A" }}>
                                          {curSymbol}{pkg.price}
                                        </div>
                                        <div style={{ fontSize: "0.75rem", color: "#64748B" }}>/ traveler</div>
                                      </div>
                                      <button
                                        onClick={() => {
                                          setSubmitError(null)
                                          setFormErrors({})
                                          setIsBookModalOpen(true)
                                        }}
                                        style={{
                                          height: 38,
                                          padding: "0 18px",
                                          background: "#111827",
                                          color: "#fff",
                                          border: "none",
                                          borderRadius: 8,
                                          fontWeight: 700,
                                          fontSize: "0.82rem",
                                          cursor: "pointer"
                                        }}
                                      >
                                        Select & Book
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                                <div>
                                  <div style={{ fontSize: "0.80rem", color: "#64748B", fontWeight: 600, textTransform: "uppercase" }}>Estimated Journey Rate</div>
                                  <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#0F172A" }}>
                                    {curSymbol}{priceAmount} <span style={{ fontSize: "0.9rem", fontWeight: 500, color: "#64748B" }}>/ traveler</span>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    setSubmitError(null)
                                    setFormErrors({})
                                    setIsBookModalOpen(true)
                                  }}
                                  style={{
                                    height: 42,
                                    padding: "0 22px",
                                    background: "#111827",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: 8,
                                    fontWeight: 700,
                                    fontSize: "0.85rem",
                                    cursor: "pointer"
                                  }}
                                >
                                  Book Now
                                </button>
                              </div>
                              <p style={{ fontSize: "0.85rem", color: "#475569", lineHeight: 1.6, margin: "0 0 16px" }}>
                                {renderFormattedText(sec.headline || sec.description || connectedTrip?.description || "Includes curated hotel accommodations, private architectural transit, all route monument admissions, and licensed guide seminars.")}
                              </p>
                              <div style={{ display: "grid", gridTemplateColumns: isSimulatedMobile ? "1fr" : "1fr 1fr", gap: 10, fontSize: "0.80rem", color: "#334155" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  <CheckCircle2 size={15} color="#16A34A" /> Selected boutique hotel accommodation
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  <CheckCircle2 size={15} color="#16A34A" /> All architectural site admissions & permits
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  <CheckCircle2 size={15} color="#16A34A" /> Licensed architect guide seminars
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  <CheckCircle2 size={15} color="#16A34A" /> Private transit & transfer coordination
                                </div>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      )
                    })()}

                    {/* ── ABOUT US SECTION ── */}
                    {sec.type === "aboutUs" && (
                      <motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.5 }}
                        style={{ background: "#FAFBFD", border: "1px solid #E5E7EB", borderRadius: 12, padding: 28, margin: "20px 0", display: "flex", gap: 20, alignItems: "flex-start" }}
                      >
                        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#111827", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "1.2rem", flexShrink: 0 }}>
                          A
                        </div>
                        <div>
                          <h4 style={{ margin: "0 0 6px", fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>
                            {sec.headline || "Artchitectours Curatorial Team"}
                          </h4>
                          <p style={{ margin: "0 0 12px", fontSize: "0.85rem", color: "#4B5563", lineHeight: 1.6 }}>
                            {sec.description || "Specialized architectural tours and master seminars led by registered architects, architectural historians, and urban designers. Providing authentic backstage access to icons of 20th and 21st-century design worldwide since 2004."}
                          </p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: "0.80rem", color: "#2563EB", fontWeight: 600 }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Globe size={14} aria-hidden="true" /> artchitectourstravel.com</span>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Mail size={14} aria-hidden="true" /> info@artchitectours.com</span>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Phone size={14} aria-hidden="true" /> +34 932 724 676</span>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* ── DETAILED ITEMS LIST FOR THIS SECTION ── */}
                    {sec.items && sec.items.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 32, marginTop: 24 }}>
                        {sec.items.map((item, itemIdx) => {
                          // A resource link without a valid destination URL is not shown at all (client 2.9)
                          if (item.type === "link" && !normalizeExternalUrl(item.linkUrl || item.url) && !item.description) return null
                          return (
                            <motion.div
                              key={item.id || itemIdx}
                              initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true, amount: 0.15 }}
                              transition={{
                                duration: prefersReducedMotion ? 0 : 0.45,
                                delay: prefersReducedMotion ? 0 : Math.min((itemIdx % 5) * 0.08, 0.35),
                                ease: [0.22, 1, 0.36, 1]
                              }}
                              style={{ display: "flex", flexDirection: "column", gap: 8 }}
                            >
                              
                              {/* Item Header with Clean Vector Icon Matching WeTravel */}
                              {(() => {
                                const transportMode = item.type === "transport" ? getTransportMode(item) : null
                                const TransportIcon = transportMode ? (TRANSPORT_MODE_ICONS[transportMode.value] || Car) : Car
                                // Date/time line BEFORE the description (client 2.5). The date is
                                // hidden with "Hide date"; the time and duration stay visible.
                                // Transport / flight / accommodation show their own dep-arr /
                                // check-in-out lines in the card below, before the description.
                                const ownDateLayout = ["flight", "transport", "accommodation"].includes(item.type)
                                const headerDateTime = ownDateLayout ? "" : formatItemDateTime(item.hideDate ? "" : item.date, item.time)
                                return (
                                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 }}>
                                      {item.type === "flight" && <Plane size={16} color="#334155" />}
                                      {item.type === "transport" && <TransportIcon size={16} color="#334155" aria-label={transportMode?.label || "Transport"} />}
                                      {item.type === "accommodation" && <Bed size={16} color="#334155" />}
                                      {item.type === "activity" && <Camera size={16} color="#334155" />}
                                      {item.type === "meal" && <Utensils size={16} color="#334155" />}
                                      {!["flight", "transport", "accommodation", "activity", "meal"].includes(item.type) && <MapPin size={16} color="#334155" />}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <h3 style={{ fontSize: "1.05rem", fontWeight: 600, color: "#111827", margin: 0 }}>
                                        {item.title}
                                      </h3>
                                      {transportMode && (
                                        <div data-testid="transport-mode" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.75rem", fontWeight: 600, color: "#334155", background: "#F1F5F9", border: "1px solid #E2E8F0", borderRadius: 999, padding: "2px 10px", marginTop: 4 }}>
                                          <TransportIcon size={13} color="#334155" />
                                          <span>{transportMode.label}</span>
                                        </div>
                                      )}
                                      {(headerDateTime || (item.type === "activity" && item.duration)) && (
                                        <div data-testid="item-datetime" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6, fontSize: "0.78rem", color: "#64748B", fontWeight: 500, marginTop: 3, marginBottom: 4 }}>
                                          {headerDateTime && <Clock size={13} color="#94A3B8" />}
                                          {headerDateTime && <span>{headerDateTime}</span>}
                                          {item.type === "activity" && item.duration && (
                                            <span>{headerDateTime ? "· " : ""}Duration: <span style={{ fontWeight: 600, color: "#111827" }}>{item.duration}</span></span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )
                              })()}

                              {/* Item Details */}
                              {/* 1. FLIGHT CARD (Matching image 4) */}
                              {item.type === "flight" && (() => {
                                const dep = item.depHideDate ? formatItemDateTime("", item.depTime) : formatItemDateTime(item.depDate, item.depTime)
                                const arr = item.arrHideDate ? formatItemDateTime("", item.arrTime) : formatItemDateTime(item.arrDate, item.arrTime)
                                return (
                                  <div style={{ background: "#FAFAFA", border: "1px solid #E2E8F0", borderRadius: 8, padding: "16px 20px", margin: "6px 0 10px" }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                                      <div style={{ fontSize: "0.82rem", color: "#64748B", fontWeight: 500 }}>
                                        {[item.depAirportCode, dep].filter(Boolean).join(" · ")}
                                      </div>
                                      <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#94A3B8", flex: 1, margin: "0 20px" }}>
                                        <div style={{ flex: 1, borderTop: "1.5px dashed #CBD5E1" }} />
                                        <Plane size={15} color="#475569" style={{ transform: "rotate(90deg)" }} />
                                        <div style={{ flex: 1, borderTop: "1.5px dashed #CBD5E1" }} />
                                      </div>
                                      <div style={{ fontSize: "0.82rem", color: "#64748B", fontWeight: 500 }}>
                                        {[item.arrAirportCode, arr].filter(Boolean).join(" · ")}
                                      </div>
                                    </div>
                                    {item.airline && (
                                      <div style={{ fontSize: "0.80rem", color: "#334155", fontWeight: 600, marginBottom: 4 }}>
                                        {item.airline} {item.flightNumber ? `· ${item.flightNumber}` : ""}
                                      </div>
                                    )}
                                    {item.description && (
                                      <p style={{ margin: 0, fontSize: "0.82rem", color: "#64748B", lineHeight: 1.5, ...descriptionStyle }}>
                                        {renderFormattedText(item.description)}
                                      </p>
                                    )}
                                  </div>
                                )
                              })()}

                              {/* 2. TRANSPORT / TRANSFER (Matching image 4) */}
                              {item.type === "transport" && (() => {
                                const dep = item.depHideDate ? formatItemDateTime("", item.depTime) : formatItemDateTime(item.depDate, item.depTime)
                                const arr = item.arrHideDate ? formatItemDateTime("", item.arrTime) : formatItemDateTime(item.arrDate, item.arrTime)
                                return (
                                  <div style={{ margin: "4px 0 8px" }}>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 6 }}>
                                      <div>
                                        <div style={{ fontSize: "0.75rem", color: "#94A3B8", textTransform: "uppercase", fontWeight: 500 }}>Departure</div>
                                        <div style={{ fontSize: "0.85rem", color: "#334155", fontWeight: 600 }}>{item.depAddress || item.depTitle || "Departure Point"}</div>
                                        {dep && <div data-testid="transport-dep" style={{ fontSize: "0.78rem", color: "#64748B", marginTop: 2 }}>{dep}</div>}
                                      </div>
                                      <div>
                                        <div style={{ fontSize: "0.75rem", color: "#94A3B8", textTransform: "uppercase", fontWeight: 500 }}>Arrival</div>
                                        <div style={{ fontSize: "0.85rem", color: "#334155", fontWeight: 600 }}>{item.arrAddress || item.arrTitle || "Destination Point"}</div>
                                        {arr && <div data-testid="transport-arr" style={{ fontSize: "0.78rem", color: "#64748B", marginTop: 2 }}>{arr}</div>}
                                      </div>
                                    </div>
                                    {item.notes && (
                                      <div style={{ fontSize: "0.80rem", color: "#64748B", fontStyle: "italic", marginBottom: 4 }}>
                                        {item.notes}
                                      </div>
                                    )}
                                    {item.description && (
                                      <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: 1.6, ...descriptionStyle }}>
                                        {renderFormattedText(item.description)}
                                      </p>
                                    )}
                                  </div>
                                )
                              })()}

                              {/* 3. ACCOMMODATION (Matching image 4) */}
                              {item.type === "accommodation" && (() => {
                                const checkIn = item.checkInHideDate ? formatItemDateTime("", item.checkInTime) : formatItemDateTime(item.checkInDate, item.checkInTime)
                                const checkOut = item.checkOutHideDate ? formatItemDateTime("", item.checkOutTime) : formatItemDateTime(item.checkOutDate, item.checkOutTime)
                                const websiteUrl = normalizeExternalUrl(item.website)
                                return (
                                  <div style={{ margin: "4px 0 8px" }}>
                                    {(checkIn || checkOut) && (
                                      <div data-testid="accommodation-dates" style={{ display: "flex", flexWrap: "wrap", gap: "4px 20px", fontSize: "0.82rem", color: "#64748B", marginBottom: 8 }}>
                                        {checkIn && <div>Check in: <span style={{ fontWeight: 600, color: "#334155" }}>{checkIn}</span></div>}
                                        {checkOut && <div>Check out: <span style={{ fontWeight: 600, color: "#334155" }}>{checkOut}</span></div>}
                                      </div>
                                    )}
                                    {item.description && (
                                      <p style={{ margin: "0 0 12px 0", fontSize: "0.85rem", color: "#475569", lineHeight: 1.6, ...descriptionStyle }}>
                                        {renderFormattedText(item.description)}
                                      </p>
                                    )}
                                    {(item.address || item.phone || item.email) && (
                                      <div style={{ background: "#F8FAFC", border: "1px solid #F1F5F9", borderRadius: 8, padding: "12px 16px", marginBottom: 12, fontSize: "0.80rem", color: "#64748B", lineHeight: 1.5 }}>
                                        {item.address && <div style={{ fontWeight: 600, color: "#334155" }}>{item.address}</div>}
                                        <div style={{ marginTop: 2 }}>
                                          {item.phone && <span>phone: {item.phone} </span>}
                                          {item.email && <span>/ E-Mail: <a href={`mailto:${item.email}`} style={{ color: "#2563EB", textDecoration: "none" }}>{item.email}</a></span>}
                                        </div>
                                      </div>
                                    )}
                                    {websiteUrl && (
                                      <a
                                        href={websiteUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: 8,
                                          height: 36,
                                          padding: "0 18px",
                                          border: "1px solid #CBD5E1",
                                          borderRadius: 8,
                                          background: "#FFFFFF",
                                          color: "#334155",
                                          fontSize: "0.82rem",
                                          fontWeight: 600,
                                          textDecoration: "none",
                                          transition: "all 0.15s"
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = "#111827"}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = "#CBD5E1"}
                                      >
                                        <span>Hotel Website</span>
                                        <ExternalLink size={13} />
                                      </a>
                                    )}
                                  </div>
                                )
                              })()}

                              {/* 4. ACTIVITY & WALKING TOURS (date, time and duration are in the header line above) */}
                              {item.type === "activity" && item.description && (
                                <div style={{ margin: "4px 0 8px" }}>
                                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: 1.65, ...descriptionStyle }}>
                                    {renderFormattedText(item.description)}
                                  </p>
                                </div>
                              )}

                              {/* 5. MEALS & DINNERS (date and time are in the header line above) */}
                              {item.type === "meal" && item.description && (
                                <div style={{ margin: "4px 0 8px" }}>
                                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569", lineHeight: 1.65, ...descriptionStyle }}>
                                    {renderFormattedText(item.description)}
                                  </p>
                                </div>
                              )}

                              {/* 6. HIGHLIGHT CALLOUT BOX */}
                              {item.type === "highlight" && (() => {
                                const color = item.highlightColor || "#FFFBEB"
                                const colorMap = {
                                  "#F1F5F9": { border: "#CBD5E1", text: "#334155" },
                                  "#E0F2FE": { border: "#BAE6FD", text: "#0369A1" },
                                  "#DCFCE7": { border: "#BBF7D0", text: "#15803D" },
                                  "#FEF9C3": { border: "#FDE68A", text: "#78350F" },
                                  "#FFFBEB": { border: "#FDE68A", text: "#78350F" },
                                  "#FCE7F3": { border: "#FBCFE8", text: "#BE185D" },
                                  "#FFFFFF": { border: "#E2E8F0", text: "#334155" }
                                }
                                const theme = colorMap[color] || { border: "#E2E8F0", text: "#334155" }
                                return (
                                  <div style={{ display: "flex", gap: 12, padding: "16px", background: color, border: `1.5px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontSize: "0.85rem", marginTop: 4 }}>
                                    <Megaphone size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                                    <div style={{ flex: 1, lineHeight: 1.6 }}>
                                      {item.title && item.title !== "Highlight" && (
                                        <div style={{ fontWeight: 700, marginBottom: 4 }}>{item.title}</div>
                                      )}
                                      <div style={descriptionStyle}>{renderFormattedText(item.description || item.highlightText)}</div>
                                    </div>
                                  </div>
                                )
                              })()}

                              {/* 7. INTERACTIVE EMBEDDED MAP - No Duplicate Title */}
                              {item.type === "map" && (() => {
                                const mapQuery = item.address || item.title || ""
                                const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`
                                return (
                                  <div style={{ marginTop: 8, borderRadius: 8, overflow: "hidden", border: "1px solid #E2E8F0" }}>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: "0.88rem", color: "#1E293B" }}>
                                        <MapIcon size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
                                        <span style={{ fontWeight: 600 }}>{item.address || "Interactive Map"}</span>
                                      </div>
                                      {mapQuery && (
                                        <a
                                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          style={{ color: "#2563EB", fontSize: "0.8rem", textDecoration: "none", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
                                        >
                                          Open Maps <ExternalLink size={12} aria-hidden="true" />
                                        </a>
                                      )}
                                    </div>
                                    {mapQuery ? (
                                      <iframe
                                        title="Interactive Map"
                                        src={embedUrl}
                                        width="100%"
                                        height="280"
                                        style={{ border: 0, display: "block" }}
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                      />
                                    ) : (
                                      <div style={{ padding: 24, textAlign: "center", color: "#64748B", background: "#F8FAFC", fontSize: "0.85rem" }}>
                                        Location details pending.
                                      </div>
                                    )}
                                  </div>
                                )
                              })()}

                              {/* 8. BOOKING BUTTON — a button without a valid URL opens the booking request form instead of reloading this page */}
                              {item.type === "bookingButton" && (() => {
                                const buttonUrl = normalizeExternalUrl(item.buttonUrl)
                                const buttonStyle = {
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  height: 42,
                                  padding: "0 24px",
                                  background: item.highlightColor || "#111827",
                                  color: (item.buttonTextTheme || "Light").toLowerCase() === "dark" ? "#1E293B" : "#FFFFFF",
                                  borderRadius: 8,
                                  fontWeight: 600,
                                  fontSize: "0.9rem",
                                  textDecoration: "none",
                                  border: "none",
                                  cursor: "pointer"
                                }
                                const label = (typeof item.buttonText === "string" && item.buttonText.trim()) ? item.buttonText : "Book Now"
                                return (
                                  <div style={{ marginTop: 8 }}>
                                    {buttonUrl ? (
                                      <a href={buttonUrl} target="_blank" rel="noopener noreferrer" style={buttonStyle}>{label}</a>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSubmitError(null)
                                          setFormErrors({})
                                          setIsBookModalOpen(true)
                                        }}
                                        style={buttonStyle}
                                      >
                                        {label}
                                      </button>
                                    )}
                                  </div>
                                )
                              })()}

                              {/* 9. ATTACHMENT / DOCUMENT (client 2.8) */}
                              {item.type === "attachment" && (() => {
                                const fileUrl = resolveUploadUrl(item.attachmentUrl || item.fileUrl || item.url)
                                const fileName = item.attachmentName || item.fileName || item.title || "Document"
                                const sizeLabel = getAttachmentSizeLabel(item)
                                return (
                                  <div data-testid="attachment-card" style={{ marginTop: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 16px", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, overflow: "hidden" }}>
                                      <FileText size={22} aria-hidden="true" style={{ flexShrink: 0, color: "#2563EB" }} />
                                      <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#1E293B", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                                          {fileName}
                                        </div>
                                        {sizeLabel && (
                                          <div data-testid="attachment-size" style={{ fontSize: "0.75rem", color: "#64748B" }}>
                                            {sizeLabel}
                                          </div>
                                        )}
                                        {!fileUrl && (
                                          <div style={{ fontSize: "0.75rem", color: "#94A3B8" }}>File not available yet</div>
                                        )}
                                      </div>
                                    </div>
                                    {fileUrl && (
                                      // Cross-origin files ignore the download attribute: the file then
                                      // opens in a new tab, where the browser offers to save it.
                                      <a
                                        data-testid="attachment-download"
                                        href={fileUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        download={fileName}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: 6,
                                          padding: "7px 14px",
                                          background: "#1E293B",
                                          color: "#FFFFFF",
                                          borderRadius: 6,
                                          fontSize: "0.80rem",
                                          fontWeight: 600,
                                          textDecoration: "none",
                                          flexShrink: 0
                                        }}
                                      >
                                        <Download size={14} />
                                        <span>Download</span>
                                      </a>
                                    )}
                                  </div>
                                )
                              })()}

                              {/* 10. RESOURCE LINK — only rendered with a valid destination URL (client 2.9) */}
                              {item.type === "link" && (() => {
                                const linkUrl = normalizeExternalUrl(item.linkUrl || item.url)
                                const linkLabel = item.linkTitle || item.linkText || item.title || "Open resource"
                                return (
                                  <>
                                    {item.description && (
                                      <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "#475569", lineHeight: 1.65, ...descriptionStyle }}>
                                        {renderFormattedText(item.description)}
                                      </p>
                                    )}
                                    {linkUrl && (
                                      <div style={{ marginTop: 8 }}>
                                        <a
                                          data-testid="resource-link"
                                          href={linkUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 8,
                                            height: 38,
                                            padding: "0 18px",
                                            border: "1px solid #CBD5E1",
                                            borderRadius: 8,
                                            background: "#FFFFFF",
                                            color: "#1E293B",
                                            fontSize: "0.84rem",
                                            fontWeight: 600,
                                            textDecoration: "none",
                                            transition: "all 0.15s"
                                          }}
                                          onMouseEnter={e => e.currentTarget.style.borderColor = "#111827"}
                                          onMouseLeave={e => e.currentTarget.style.borderColor = "#CBD5E1"}
                                        >
                                          <span>{linkLabel}</span>
                                          <ExternalLink size={14} />
                                        </a>
                                      </div>
                                    )}
                                  </>
                                )
                              })()}

                              {/* Item Photo / Image */}
                              {(item.image || (item.images && item.images[0])) && (
                                <div style={{ marginTop: 10, borderRadius: 8, overflow: "hidden", border: "1px solid #E2E8F0" }}>
                                  <img
                                    src={item.image || item.images[0]}
                                    alt={item.title || "Itinerary photo"}
                                    referrerPolicy="no-referrer"
                                    onError={e => { e.currentTarget.onerror = null; e.currentTarget.style.opacity = "0.7" }}
                                    style={{ width: "100%", maxHeight: 380, objectFit: "cover", display: "block" }}
                                  />
                                </div>
                              )}

                              {/* Generic item fallback */}
                              {!["flight", "transport", "accommodation", "activity", "meal", "highlight", "map", "bookingButton", "attachment", "link", "image"].includes(item.type) && item.description && (
                                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "#475569", lineHeight: 1.65, ...descriptionStyle }}>
                                  {renderFormattedText(item.description)}
                                </p>
                              )}

                            </motion.div>
                          )
                        })}
                      </div>
                    )}

                  </div>
                </div>
              </React.Fragment>
            )
          })
        })()}

        {/* Bottom Call to Action */}
        <div style={{ position: "relative", zIndex: 50, padding: "48px 24px", background: "#111827", color: "#fff", textAlign: "center" }}>
            <h3 style={{ fontSize: "1.4rem", fontWeight: 700, margin: "0 0 10px" }}>
              Ready to Experience This Architecture Journey?
            </h3>
            <p style={{ fontSize: "0.9rem", color: "#9CA3AF", margin: "0 0 24px", maxWidth: 520, marginLeft: "auto", marginRight: "auto" }}>
              Book directly online or request customized departure dates, private architect seminars, and personalized itineraries.
            </p>
            <button
              onClick={() => {
                setSubmitError(null)
                setFormErrors({})
                setIsBookModalOpen(true)
              }}
              style={{
                height: 44,
                padding: "0 30px",
                background: "#FFFFFF",
                color: "#111827",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: "0.88rem",
                cursor: "pointer"
              }}
            >
              Inquire & Book Now
            </button>
          </div>

        </div>
      </div>

      {/* ── MODALS & DRAWERS ── */}

      {/* 1. BOOK NOW MODAL (With Comprehensive Validation, Error Callouts & Email Confirmation) */}
      <AnimatePresence>
        {isBookModalOpen && (
          <div 
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(4px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: 16
            }}
            onClick={() => setIsBookModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95, y: prefersReducedMotion ? 0 : 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95, y: prefersReducedMotion ? 0 : 15 }}
              onClick={e => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 540,
                background: "#fff",
                borderRadius: 16,
                padding: "28px 32px",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
                maxHeight: "90vh",
                overflowY: "auto"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                  <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#111827", margin: 0 }}>
                    Book Your Itinerary
                  </h3>
                  <div style={{ fontSize: "0.80rem", color: "#6B7280", marginTop: 4 }}>
                    {title}
                  </div>
                </div>
                <button
                  onClick={() => setIsBookModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}
                >
                  <X size={20} />
                </button>
              </div>

              {bookingSubmitted ? (
                /* Success State with Confirmation Feedback */
                <div style={{ textAlign: "center", padding: "20px 8px" }}>
                  <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#DCFCE7", color: "#16A34A", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                    <CheckCircle2 size={36} />
                  </div>
                  <h4 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#111827", margin: "0 0 8px" }}>
                    Booking Inquiry Received!
                  </h4>
                  <p style={{ fontSize: "0.88rem", color: "#4B5563", lineHeight: 1.6, marginBottom: 20 }}>
                    Thank you, <strong>{bookingForm.fullName}</strong>. A confirmation email has been dispatched to <strong>{bookingForm.email}</strong>.
                  </p>

                  <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, textAlign: "left", marginBottom: 24, fontSize: "0.82rem", color: "#374151" }}>
                    <div style={{ fontWeight: 700, color: "#111827", marginBottom: 8, textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: "0.06em" }}>
                      Summary of Your Request
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      <div><strong>Itinerary:</strong> {title}</div>
                      <div><strong>Travelers:</strong> {bookingForm.travelers} guests</div>
                      <div><strong>Schedule:</strong> {bookingForm.preferredSchedule}</div>
                      <div><strong>Country:</strong> {bookingForm.country}</div>
                      {bookingForm.departureDate && <div><strong>Date:</strong> {formatDate(bookingForm.departureDate)}</div>}
                    </div>
                  </div>

                  <p style={{ fontSize: "0.82rem", color: "#6B7280", lineHeight: 1.5, marginBottom: 24 }}>
                    Our architectural travel team will review your parameters and follow up with a personalized proposal and payment instructions within <strong>24 to 48 hours</strong>.
                  </p>

                  <button
                    onClick={() => {
                      setBookingSubmitted(false)
                      setIsBookModalOpen(false)
                      setBookingForm({
                        fullName: "",
                        email: "",
                        phone: "",
                        country: "",
                        travelers: 2,
                        preferredSchedule: "morning",
                        departureDate: "",
                        notes: "",
                        termsAccepted: false
                      })
                    }}
                    style={{
                      height: 42,
                      padding: "0 28px",
                      background: "#111827",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      fontWeight: 700,
                      cursor: "pointer",
                      fontSize: "0.85rem"
                    }}
                  >
                    Done
                  </button>
                </div>
              ) : (
                /* Booking Form with Validation & Feedback */
                <form onSubmit={handleBookingSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  
                  {/* Submission Error Banner */}
                  {submitError && (
                    <div style={{ background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: 8, padding: "12px 14px", color: "#991B1B", fontSize: "0.82rem", display: "flex", gap: 10, alignItems: "center" }}>
                      <AlertCircle size={18} style={{ flexShrink: 0 }} />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Full Name */}
                  <div>
                    <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                      Full Name <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Maria Gonzalez"
                      value={bookingForm.fullName}
                      onChange={e => {
                        setBookingForm(p => ({ ...p, fullName: e.target.value }))
                        if (formErrors.fullName) setFormErrors(p => ({ ...p, fullName: null }))
                      }}
                      style={{
                        width: "100%",
                        height: 40,
                        border: formErrors.fullName ? "1.5px solid #EF4444" : "1.5px solid #E5E7EB",
                        borderRadius: 8,
                        padding: "0 12px",
                        boxSizing: "border-box",
                        fontSize: "0.85rem",
                        outline: "none"
                      }}
                    />
                    {formErrors.fullName && (
                      <span style={{ fontSize: "0.72rem", color: "#EF4444", marginTop: 3, display: "block" }}>
                        {formErrors.fullName}
                      </span>
                    )}
                  </div>

                  {/* Email & Phone Grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                        Email Address <span style={{ color: "#EF4444" }}>*</span>
                      </label>
                      <input
                        type="email"
                        placeholder="client@example.com"
                        value={bookingForm.email}
                        onChange={e => {
                          setBookingForm(p => ({ ...p, email: e.target.value }))
                          if (formErrors.email) setFormErrors(p => ({ ...p, email: null }))
                        }}
                        style={{
                          width: "100%",
                          height: 40,
                          border: formErrors.email ? "1.5px solid #EF4444" : "1.5px solid #E5E7EB",
                          borderRadius: 8,
                          padding: "0 12px",
                          boxSizing: "border-box",
                          fontSize: "0.85rem",
                          outline: "none"
                        }}
                      />
                      {formErrors.email && (
                        <span style={{ fontSize: "0.72rem", color: "#EF4444", marginTop: 3, display: "block" }}>
                          {formErrors.email}
                        </span>
                      )}
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                        Phone Number <span style={{ color: "#EF4444" }}>*</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="+34 600 000 000"
                        value={bookingForm.phone}
                        onChange={e => {
                          setBookingForm(p => ({ ...p, phone: e.target.value }))
                          if (formErrors.phone) setFormErrors(p => ({ ...p, phone: null }))
                        }}
                        style={{
                          width: "100%",
                          height: 40,
                          border: formErrors.phone ? "1.5px solid #EF4444" : "1.5px solid #E5E7EB",
                          borderRadius: 8,
                          padding: "0 12px",
                          boxSizing: "border-box",
                          fontSize: "0.85rem",
                          outline: "none"
                        }}
                      />
                      {formErrors.phone && (
                        <span style={{ fontSize: "0.72rem", color: "#EF4444", marginTop: 3, display: "block" }}>
                          {formErrors.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Country & Travelers Grid */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                        Country of Residence <span style={{ color: "#EF4444" }}>*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Spain, United States..."
                        value={bookingForm.country}
                        onChange={e => {
                          setBookingForm(p => ({ ...p, country: e.target.value }))
                          if (formErrors.country) setFormErrors(p => ({ ...p, country: null }))
                        }}
                        style={{
                          width: "100%",
                          height: 40,
                          border: formErrors.country ? "1.5px solid #EF4444" : "1.5px solid #E5E7EB",
                          borderRadius: 8,
                          padding: "0 12px",
                          boxSizing: "border-box",
                          fontSize: "0.85rem",
                          outline: "none"
                        }}
                      />
                      {formErrors.country && (
                        <span style={{ fontSize: "0.72rem", color: "#EF4444", marginTop: 3, display: "block" }}>
                          {formErrors.country}
                        </span>
                      )}
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                        Travelers <span style={{ color: "#EF4444" }}>*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={bookingForm.travelers}
                        onChange={e => {
                          setBookingForm(p => ({ ...p, travelers: Number(e.target.value) }))
                          if (formErrors.travelers) setFormErrors(p => ({ ...p, travelers: null }))
                        }}
                        style={{
                          width: "100%",
                          height: 40,
                          border: formErrors.travelers ? "1.5px solid #EF4444" : "1.5px solid #E5E7EB",
                          borderRadius: 8,
                          padding: "0 12px",
                          boxSizing: "border-box",
                          fontSize: "0.85rem",
                          outline: "none"
                        }}
                      />
                      {formErrors.travelers && (
                        <span style={{ fontSize: "0.72rem", color: "#EF4444", marginTop: 3, display: "block" }}>
                          {formErrors.travelers}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Schedule Preference & Departure Date */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                        Schedule Preference
                      </label>
                      <select
                        value={bookingForm.preferredSchedule}
                        onChange={e => setBookingForm(p => ({ ...p, preferredSchedule: e.target.value }))}
                        style={{ width: "100%", height: 40, border: "1.5px solid #E5E7EB", borderRadius: 8, padding: "0 10px", boxSizing: "border-box", fontSize: "0.85rem", background: "#fff", outline: "none" }}
                      >
                        <option value="morning">Morning departures</option>
                        <option value="afternoon">Afternoon departures</option>
                        <option value="flexible">Flexible</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                        Preferred Date (Optional)
                      </label>
                      <DateInput
                        value={bookingForm.departureDate}
                        onChange={e => setBookingForm(p => ({ ...p, departureDate: e.target.value }))}
                        style={{ width: "100%", height: 40, border: "1.5px solid #E5E7EB", borderRadius: 8, padding: "0 10px", boxSizing: "border-box", fontSize: "0.85rem", background: "#fff", outline: "none" }}
                      />
                    </div>
                  </div>

                  {/* Special Requests / Notes */}
                  <div>
                    <label style={{ display: "block", fontSize: "0.80rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                      Special Requests / Architecture Focus
                    </label>
                    <textarea
                      placeholder="e.g. Dietary preferences, specific building access requests, CPD accreditation..."
                      value={bookingForm.notes}
                      onChange={e => setBookingForm(p => ({ ...p, notes: e.target.value }))}
                      rows={2}
                      style={{ width: "100%", border: "1.5px solid #E5E7EB", borderRadius: 8, padding: 10, boxSizing: "border-box", fontSize: "0.85rem", outline: "none" }}
                    />
                  </div>

                  {/* Terms & GDPR Agreement */}
                  <div>
                    <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", fontSize: "0.78rem", color: "#4B5563" }}>
                      <input
                        type="checkbox"
                        checked={bookingForm.termsAccepted}
                        onChange={e => {
                          setBookingForm(p => ({ ...p, termsAccepted: e.target.checked }))
                          if (formErrors.termsAccepted) setFormErrors(p => ({ ...p, termsAccepted: null }))
                        }}
                        style={{ marginTop: 2 }}
                      />
                      <span>
                        I agree to Artchitectours processing my inquiry and sending trip confirmation details. <span style={{ color: "#EF4444" }}>*</span>
                      </span>
                    </label>
                    {formErrors.termsAccepted && (
                      <span style={{ fontSize: "0.72rem", color: "#EF4444", marginTop: 3, display: "block" }}>
                        {formErrors.termsAccepted}
                      </span>
                    )}
                  </div>

                  {/* Modal Action Buttons */}
                  <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                    <button
                      type="button"
                      onClick={() => setIsBookModalOpen(false)}
                      style={{ height: 40, padding: "0 18px", border: "1px solid #E5E7EB", background: "#fff", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={bookingSubmitting}
                      style={{
                        height: 40,
                        padding: "0 22px",
                        background: "#111827",
                        color: "#fff",
                        border: "none",
                        borderRadius: 8,
                        fontWeight: 700,
                        fontSize: "0.85rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 8
                      }}
                    >
                      {bookingSubmitting ? (
                        <>
                          <div style={{ width: 14, height: 14, border: "2px solid #fff", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                          <span>Sending Inquiry…</span>
                        </>
                      ) : (
                        <span>Submit Booking Inquiry</span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. SHARE MODAL */}
      <AnimatePresence>
        {isShareModalOpen && (
          <div 
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: 16
            }}
            onClick={() => setIsShareModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95 }}
              onClick={e => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 480,
                background: "#fff",
                borderRadius: 16,
                padding: "24px 28px",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#111827", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  <Share2 size={18} color="#2563EB" /> Share Itinerary
                </h3>
                <button
                  onClick={() => setIsShareModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}
                >
                  <X size={18} />
                </button>
              </div>

              <p style={{ fontSize: "0.85rem", color: "#4B5563", margin: "0 0 16px" }}>
                Anyone with this link can view this interactive itinerary presentation on desktop or mobile.
              </p>

              <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
                <input
                  readOnly
                  value={shareUrl}
                  style={{
                    flex: 1,
                    height: 40,
                    padding: "0 12px",
                    border: "1.5px solid #E5E7EB",
                    borderRadius: 8,
                    fontSize: "0.82rem",
                    color: "#2563EB",
                    background: "#F8FAFC",
                    outline: "none"
                  }}
                />
                <button
                  onClick={handleCopyLink}
                  style={{
                    height: 40,
                    padding: "0 18px",
                    background: copiedLink ? "#16A34A" : "#111827",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6
                  }}
                >
                  {copiedLink ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedLink ? "Copied" : "Copy"}</span>
                </button>
              </div>

              {/* Share Channels */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <a
                  href={`mailto:?subject=${encodeURIComponent("Itinerary: " + title)}&body=${encodeURIComponent("Check out this architectural itinerary:\n" + shareUrl)}`}
                  style={{
                    height: 38,
                    borderRadius: 8,
                    border: "1px solid #E5E7EB",
                    background: "#F9FAFB",
                    color: "#374151",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    textDecoration: "none",
                    fontSize: "0.82rem",
                    fontWeight: 600
                  }}
                >
                  <Mail size={15} /> Email Link
                </a>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(title + ": " + shareUrl)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    height: 38,
                    borderRadius: 8,
                    border: "1px solid #BBF7D0",
                    background: "#F0FDF4",
                    color: "#166534",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    textDecoration: "none",
                    fontSize: "0.82rem",
                    fontWeight: 600
                  }}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. FEEDBACK & NOTES MODAL */}
      <AnimatePresence>
        {isFeedbackModalOpen && (
          <div 
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              padding: 16
            }}
            onClick={() => setIsFeedbackModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.95 }}
              onClick={e => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 520,
                background: "#fff",
                borderRadius: 16,
                padding: "24px 28px",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
                maxHeight: "85vh",
                display: "flex",
                flexDirection: "column"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#111827", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  <MessageSquare size={18} color="#2563EB" /> Itinerary Notes & Comments
                </h3>
                <button
                  onClick={() => setIsFeedbackModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Comments list */}
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 20, maxHeight: 280 }}>
                {feedbackList.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem", fontStyle: "italic" }}>
                    No notes recorded yet. Feel free to leave questions or suggestions below!
                  </div>
                ) : (
                  feedbackList.map(item => (
                    <div key={item.id} style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "#1E293B" }}>{item.author}</span>
                        <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{formatFeedbackDate(item.date)}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: "0.82rem", color: "#475569", lineHeight: 1.5 }}>{item.text}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Form to add note */}
              <form onSubmit={handleFeedbackSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <input
                  placeholder="Your Name (Optional)"
                  value={newFeedbackName}
                  onChange={e => setNewFeedbackName(e.target.value)}
                  style={{ height: 36, border: "1.5px solid #E5E7EB", borderRadius: 6, padding: "0 10px", fontSize: "0.82rem", outline: "none" }}
                />
                <textarea
                  required
                  placeholder="Add a revision note, request or question about this itinerary..."
                  value={newFeedbackText}
                  onChange={e => setNewFeedbackText(e.target.value)}
                  rows={2}
                  style={{ border: "1.5px solid #E5E7EB", borderRadius: 6, padding: 10, fontSize: "0.82rem", outline: "none" }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="submit"
                    disabled={feedbackSubmitting}
                    style={{
                      height: 36,
                      padding: "0 18px",
                      background: "#2563EB",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      fontWeight: 600,
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6
                    }}
                  >
                    <Send size={13} />
                    <span>Post Comment</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Back to Top Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            onClick={() => scrollToSection(sections[0]?.id)}
            title="Scroll back to top"
            style={{
              position: "fixed",
              bottom: 24,
              right: 24,
              width: 44,
              height: 44,
              borderRadius: "50%",
              background: "#111827",
              color: "#FFFFFF",
              border: "1.5px solid rgba(255,255,255,0.15)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              zIndex: 90,
              outline: "none"
            }}
            whileHover={{ scale: 1.08, background: "#1F2937" }}
            whileTap={{ scale: 0.95 }}
          >
            <ArrowUp size={19} strokeWidth={2.5} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Global CSS for Shared Itinerary Presentation */}
      <style>{`
        html, body {
          overflow-y: auto !important;
          overflow-x: hidden !important;
          height: auto !important;
        }
        #root {
          height: auto !important;
          min-height: 100% !important;
          overflow: visible !important;
        }
        @media print {
          header { display: none !important; }
          .no-print { display: none !important; }
          body, html { overflow: visible !important; height: auto !important; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
