import React, { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  X, Undo, Redo, Plus, Pencil, Trash2, ArrowUp, ArrowDown, Bookmark, 
  CornerDownLeft, ChevronLeft, Eye, Settings, Share2, Copy, Check, Eraser,
  Bed, Camera, Utensils, Car, Plane, Compass, Megaphone, Image, MousePointer, Search,
  Smartphone, MessageSquare, ExternalLink, Send, HelpCircle, CheckCircle, Lock, Globe, DollarSign, Calendar, Mail, User, Link as LinkIcon, FileText, Upload, Download, Loader2, RefreshCw, AlertCircle, Info, ArrowRight, ArrowLeftRight, CheckCircle2,
  Paperclip, Save, AlertTriangle,
  MapPin, PlaneTakeoff, PlaneLanding, LogIn, LogOut, Clock, Hourglass, BedDouble, Phone, Play,
  Map as MapIcon, GripVertical, Zap, EyeOff, Lightbulb, List, ListOrdered, Smile, Sparkles, Type,
  MousePointerClick, CloudCheck, Library, Star, ChevronDown
} from "lucide-react"
import { itineraryDocsApi, tripsApi, crmApi, flightApi, libraryBlocksApi } from "../lib/api"
import { useLanguage } from "../i18n"
import RouteMapVisualizer from "./RouteMapVisualizer"
import { generateAndDownloadBrochurePdf } from "../utils/itineraryPdfGenerator"
import useTripsStore from "../features/my-trips/store/useTripsStore"
import { itineraryToTripDraft } from "../features/my-trips/utils/itineraryToTrip"
import DateInput from "./DateInput"
import MediaPicker, { uploadImageFile, useUploadLimits, validateDocumentFile } from "./MediaPicker"
import { formatDate, formatDateTime, todayISO, addDaysISO } from "../utils/dates"
import {
  TRANSPORT_MODES,
  getTransportMode,
  normalizeExternalUrl as normalizeUrl,
  normalizeInlineLinks,
  getAttachmentSizeLabel,
  formatFileSize,
  resolveUploadUrl,
  isDaySection,
  renumberDaySections,
} from "../features/itineraries/itineraryUtils"
import { renderFormattedText as renderSharedFormattedText } from "../features/itineraries/FormattedText"
import { numberLocations, searchPlaces } from "../features/itineraries/geocode"
import InclusionsDnd from "../features/itineraries/InclusionsDnd"
import LocationPointInput from "../features/itineraries/LocationPointInput"
import { ItineraryIcon } from "../features/itineraries/itineraryIcons"

// Small icon sitting inline before a line of text.
const INLINE_ICON = { verticalAlign: "-2px", marginRight: 4, flexShrink: 0 }

// Destination photo catalog mapping key architectural destinations & topics to authentic photos
export const DESTINATION_PHOTOS = {
  tokyo: "/destinations/trip-tokyo.jpg",
  japan: "/destinations/trip-tokyo.jpg",
  japon: "/destinations/trip-tokyo.jpg",
  kyoto: "/destinations/trip-tokyo.jpg",
  osaka: "/destinations/trip-tokyo.jpg",
  barcelona: "/destinations/trip-barcelona.jpg",
  spain: "/destinations/trip-barcelona.jpg",
  catalonia: "/destinations/trip-barcelona.jpg",
  madrid: "/destinations/trip-barcelona.jpg",
  chicago: "/destinations/trip-chicago.jpg",
  usa: "/destinations/trip-chicago.jpg",
  america: "/destinations/trip-chicago.jpg",
  brasilia: "/destinations/trip-brasilia.jpg",
  brazil: "/destinations/trip-brasilia.jpg",
  rio: "/destinations/trip-brasilia.jpg",
  copenhagen: "/destinations/trip-copenhagen.jpg",
  denmark: "/destinations/trip-copenhagen.jpg",
  scandinavia: "/destinations/trip-copenhagen.jpg",
  marrakech: "/destinations/trip-marrakech.jpg",
  morocco: "/destinations/trip-marrakech.jpg",
  casablanca: "/destinations/trip-marrakech.jpg",
  rabat: "/destinations/trip-marrakech.jpg",
  mexico: "/destinations/trip-mexico.jpg",
  porto: "/destinations/trip-porto.jpg",
  portugal: "/destinations/trip-porto.jpg",
  lisbon: "/destinations/trip-porto.jpg",
  rotterdam: "/rotterdam-cube-houses.jpg",
  netherlands: "/rotterdam-cube-houses.jpg",
  amsterdam: "/rotterdam-cube-houses.jpg",
  france: "/src/assets/blog/south-of-france.jpg",
  paris: "/src/assets/blog/south-of-france.jpg",
  lyon: "/src/assets/blog/south-of-france.jpg",
  berlin: "/src/assets/blog/berlin.jpg",
  germany: "/vitra-campus.jpg",
  vitra: "/vitra-campus.jpg",
  basel: "/basel-rhine.jpg",
  switzerland: "/basel-rhine.jpg",
  ronchamp: "/ronchamp-chapel.jpg",
  helsinki: "/src/assets/blog/alvar-aalto.jpg",
  finland: "/src/assets/blog/alvar-aalto.jpg",
  aalto: "/src/assets/blog/alvar-aalto.jpg",
  china: "/src/assets/blog/china-real-architecture.jpg",
  beijing: "/src/assets/blog/china-real-architecture.jpg",
  shanghai: "/src/assets/blog/china-real-architecture.jpg"
}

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

export function resolveDestinationPhoto(queryStr) {
  if (!queryStr || typeof queryStr !== "string") return null
  const q = queryStr.toLowerCase()
  for (const [key, url] of Object.entries(DESTINATION_PHOTOS)) {
    if (q.includes(key)) return url
  }
  return null
}

// Convert YYYY-MM-DD dates to DD/MM/YYYY and strip any stray @ symbols
export function formatDateDisplay(dateStr) {
  if (!dateStr) return ""
  const str = String(dateStr).trim()
  const match = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (match) {
    const year = match[1]
    const month = match[2].padStart(2, "0")
    const day = match[3].padStart(2, "0")
    const remainder = str.slice(match[0].length).trim()
    const cleanRemainder = remainder ? remainder.replace(/^@\s*/, "") : ""
    return `${day}/${month}/${year}${cleanRemainder ? ` ${cleanRemainder}` : ""}`
  }
  return str.replace(/@\s*/g, "")
}

// Extensive international and regional airports database for instant autocomplete lookup
export const AIRPORTS_DATABASE = [
  // Europe
  { code: "LHR", name: "London Heathrow Airport", city: "London", country: "United Kingdom" },
  { code: "LGW", name: "London Gatwick Airport", city: "London", country: "United Kingdom" },
  { code: "STN", name: "London Stansted Airport", city: "London", country: "United Kingdom" },
  { code: "LCY", name: "London City Airport", city: "London", country: "United Kingdom" },
  { code: "CDG", name: "Charles de Gaulle Airport", city: "Paris", country: "France" },
  { code: "ORY", name: "Paris Orly Airport", city: "Paris", country: "France" },
  { code: "LYS", name: "Lyon-Saint Exupéry Airport", city: "Lyon", country: "France" },
  { code: "NCE", name: "Nice Côte d'Azur Airport", city: "Nice", country: "France" },
  { code: "MRS", name: "Marseille Provence Airport", city: "Marseille", country: "France" },
  { code: "MAD", name: "Adolfo Suárez Madrid-Barajas Airport", city: "Madrid", country: "Spain" },
  { code: "BCN", name: "Josep Tarradellas Barcelona-El Prat Airport", city: "Barcelona", country: "Spain" },
  { code: "VLC", name: "Valencia Airport", city: "Valencia", country: "Spain" },
  { code: "SVQ", name: "Seville Airport", city: "Seville", country: "Spain" },
  { code: "BIO", name: "Bilbao Airport", city: "Bilbao", country: "Spain" },
  { code: "AGP", name: "Málaga-Costa del Sol Airport", city: "Málaga", country: "Spain" },
  { code: "FCO", name: "Leonardo da Vinci-Fiumicino Airport", city: "Rome", country: "Italy" },
  { code: "CIA", name: "Rome Ciampino Airport", city: "Rome", country: "Italy" },
  { code: "MXP", name: "Milan Malpensa Airport", city: "Milan", country: "Italy" },
  { code: "LIN", name: "Milan Linate Airport", city: "Milan", country: "Italy" },
  { code: "BGY", name: "Milan Bergamo Airport", city: "Bergamo", country: "Italy" },
  { code: "VCE", name: "Venice Marco Polo Airport", city: "Venice", country: "Italy" },
  { code: "FLR", name: "Florence Peretola Airport", city: "Florence", country: "Italy" },
  { code: "NAP", name: "Naples International Airport", city: "Naples", country: "Italy" },
  { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "Germany" },
  { code: "MUC", name: "Munich Airport", city: "Munich", country: "Germany" },
  { code: "BER", name: "Berlin Brandenburg Airport", city: "Berlin", country: "Germany" },
  { code: "HAM", name: "Hamburg Airport", city: "Hamburg", country: "Germany" },
  { code: "DUS", name: "Düsseldorf Airport", city: "Düsseldorf", country: "Germany" },
  { code: "CGN", name: "Cologne Bonn Airport", city: "Cologne", country: "Germany" },
  { code: "AMS", name: "Amsterdam Airport Schiphol", city: "Amsterdam", country: "Netherlands" },
  { code: "BRU", name: "Brussels Airport", city: "Brussels", country: "Belgium" },
  { code: "CRL", name: "Brussels South Charleroi Airport", city: "Brussels", country: "Belgium" },
  { code: "ZRH", name: "Zurich Airport", city: "Zurich", country: "Switzerland" },
  { code: "GVA", name: "Geneva Airport", city: "Geneva", country: "Switzerland" },
  { code: "BSL", name: "EuroAirport Basel Mulhouse Freiburg", city: "Basel", country: "Switzerland / France" },
  { code: "VIE", name: "Vienna International Airport", city: "Vienna", country: "Austria" },
  { code: "LIS", name: "Humberto Delgado Airport", city: "Lisbon", country: "Portugal" },
  { code: "OPO", name: "Francisco Sá Carneiro Airport", city: "Porto", country: "Portugal" },
  { code: "ATH", name: "Athens International Airport", city: "Athens", country: "Greece" },
  { code: "HEL", name: "Helsinki-Vantaa Airport", city: "Helsinki", country: "Finland" },
  { code: "ARN", name: "Stockholm Arlanda Airport", city: "Stockholm", country: "Sweden" },
  { code: "OSL", name: "Oslo Airport Gardermoen", city: "Oslo", country: "Norway" },
  { code: "CPH", name: "Copenhagen Airport", city: "Copenhagen", country: "Denmark" },
  { code: "KEF", name: "Keflavík International Airport", city: "Reykjavik", country: "Iceland" },
  { code: "RKV", name: "Reykjavik Domestic Airport", city: "Reykjavik", country: "Iceland" },
  { code: "DUB", name: "Dublin Airport", city: "Dublin", country: "Ireland" },
  { code: "IST", name: "Istanbul Airport", city: "Istanbul", country: "Turkey" },
  { code: "SAW", name: "Istanbul Sabiha Gökçen Airport", city: "Istanbul", country: "Turkey" },
  { code: "WAW", name: "Warsaw Chopin Airport", city: "Warsaw", country: "Poland" },
  { code: "PRG", name: "Václav Havel Airport Prague", city: "Prague", country: "Czech Republic" },
  { code: "BUD", name: "Budapest Ferenc Liszt Airport", city: "Budapest", country: "Hungary" },

  // Americas
  { code: "JFK", name: "John F. Kennedy International Airport", city: "New York", country: "United States" },
  { code: "EWR", name: "Newark Liberty International Airport", city: "New York / Newark", country: "United States" },
  { code: "LGA", name: "LaGuardia Airport", city: "New York", country: "United States" },
  { code: "ORD", name: "O'Hare International Airport", city: "Chicago", country: "United States" },
  { code: "MDW", name: "Chicago Midway International Airport", city: "Chicago", country: "United States" },
  { code: "LAX", name: "Los Angeles International Airport", city: "Los Angeles", country: "United States" },
  { code: "SFO", name: "San Francisco International Airport", city: "San Francisco", country: "United States" },
  { code: "MIA", name: "Miami International Airport", city: "Miami", country: "United States" },
  { code: "BOS", name: "Boston Logan International Airport", city: "Boston", country: "United States" },
  { code: "SEA", name: "Seattle-Tacoma International Airport", city: "Seattle", country: "United States" },
  { code: "ATL", name: "Hartsfield-Jackson Atlanta International Airport", city: "Atlanta", country: "United States" },
  { code: "DFW", name: "Dallas/Fort Worth International Airport", city: "Dallas", country: "United States" },
  { code: "DEN", name: "Denver International Airport", city: "Denver", country: "United States" },
  { code: "IAD", name: "Washington Dulles International Airport", city: "Washington D.C.", country: "United States" },
  { code: "DCA", name: "Ronald Reagan Washington National Airport", city: "Washington D.C.", country: "United States" },
  { code: "YYZ", name: "Toronto Pearson International Airport", city: "Toronto", country: "Canada" },
  { code: "YVR", name: "Vancouver International Airport", city: "Vancouver", country: "Canada" },
  { code: "YUL", name: "Montréal-Trudeau International Airport", city: "Montreal", country: "Canada" },
  { code: "MEX", name: "Mexico City International Airport", city: "Mexico City", country: "Mexico" },
  { code: "CUN", name: "Cancún International Airport", city: "Cancún", country: "Mexico" },
  { code: "GDL", name: "Guadalajara International Airport", city: "Guadalajara", country: "Mexico" },
  { code: "BOG", name: "El Dorado International Airport", city: "Bogota", country: "Colombia" },
  { code: "LIM", name: "Jorge Chávez International Airport", city: "Lima", country: "Peru" },
  { code: "GRU", name: "São Paulo/Guarulhos International Airport", city: "São Paulo", country: "Brazil" },
  { code: "GIG", name: "Rio de Janeiro/Galeão International Airport", city: "Rio de Janeiro", country: "Brazil" },
  { code: "EZE", name: "Ministro Pistarini International Airport", city: "Buenos Aires", country: "Argentina" },
  { code: "SCL", name: "Arturo Merino Benítez International Airport", city: "Santiago", country: "Chile" },

  // Asia / Middle East / Oceania / Africa
  { code: "HND", name: "Tokyo Haneda Airport", city: "Tokyo", country: "Japan" },
  { code: "NRT", name: "Tokyo Narita International Airport", city: "Tokyo", country: "Japan" },
  { code: "KIX", name: "Kansai International Airport", city: "Osaka", country: "Japan" },
  { code: "ICN", name: "Incheon International Airport", city: "Seoul", country: "South Korea" },
  { code: "SIN", name: "Singapore Changi Airport", city: "Singapore", country: "Singapore" },
  { code: "HKG", name: "Hong Kong International Airport", city: "Hong Kong", country: "Hong Kong" },
  { code: "BKK", name: "Suvarnabhumi Airport", city: "Bangkok", country: "Thailand" },
  { code: "DXB", name: "Dubai International Airport", city: "Dubai", country: "United Arab Emirates" },
  { code: "AUH", name: "Zayed International Airport", city: "Abu Dhabi", country: "United Arab Emirates" },
  { code: "DOH", name: "Hamad International Airport", city: "Doha", country: "Qatar" },
  { code: "SYD", name: "Sydney Kingsford Smith Airport", city: "Sydney", country: "Australia" },
  { code: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "Australia" },
  { code: "AKL", name: "Auckland Airport", city: "Auckland", country: "New Zealand" },
  { code: "CAI", name: "Cairo International Airport", city: "Cairo", country: "Egypt" },
  { code: "JNB", name: "O.R. Tambo International Airport", city: "Johannesburg", country: "South Africa" },
  { code: "CPT", name: "Cape Town International Airport", city: "Cape Town", country: "South Africa" },
  { code: "RAK", name: "Marrakech Menara Airport", city: "Marrakech", country: "Morocco" }
]

// Normalize URLs to ensure safe external opening and prevent SPA route hijacking
// ("" for empty, relative admin routes or anything that is not a web address).
export function normalizeExternalUrl(rawUrl) {
  return normalizeUrl(rawUrl)
}

// Admin-chosen itinerary names that are only placeholders (client 2.10: default
// texts must not freeze "Untitled Itinerary").
export const isPlaceholderItineraryName = (name) => {
  const n = String(name || "").trim().toLowerCase()
  return !n || n === "untitled itinerary" || n === "custom architectural itinerary"
}

// Placeholder texts older versions saved into new sections.
const PLACEHOLDER_TEXTS = new Set(["Enter subtitle", "Enter headline"])
export const stripPlaceholderText = (value) => (PLACEHOLDER_TEXTS.has(String(value || "").trim()) ? "" : value)

// Popular curated flight routes for quick 1-click addition
export const POPULAR_FLIGHT_ROUTES = [
  {
    airline: "Icelandair",
    flightNumber: "FI614",
    title: "New York to Reykjavik",
    depCode: "JFK",
    depName: "John F. Kennedy International Airport",
    depCity: "New York",
    arrCode: "KEF",
    arrName: "Keflavík International Airport",
    arrCity: "Reykjavik",
    depTime: "20:00",
    arrTime: "06:15",
    duration: "5h 45m"
  },
  {
    airline: "Icelandair",
    flightNumber: "FI451",
    title: "London to Reykjavik",
    depCode: "LHR",
    depName: "London Heathrow Airport",
    depCity: "London",
    arrCode: "KEF",
    arrName: "Keflavík International Airport",
    arrCity: "Reykjavik",
    depTime: "13:00",
    arrTime: "16:10",
    duration: "3h 10m"
  },
  {
    airline: "Air France",
    flightNumber: "AF006",
    title: "Paris to New York",
    depCode: "CDG",
    depName: "Charles de Gaulle Airport",
    depCity: "Paris",
    arrCode: "JFK",
    arrName: "John F. Kennedy International Airport",
    arrCity: "New York",
    depTime: "14:15",
    arrTime: "16:45",
    duration: "8h 30m"
  },
  {
    airline: "Iberia",
    flightNumber: "IB3170",
    title: "Madrid to London",
    depCode: "MAD",
    depName: "Adolfo Suárez Madrid-Barajas Airport",
    depCity: "Madrid",
    arrCode: "LHR",
    arrName: "London Heathrow Airport",
    arrCity: "London",
    depTime: "15:40",
    arrTime: "17:10",
    duration: "2h 30m"
  },
  {
    airline: "Swiss",
    flightNumber: "LX353",
    title: "London to Zurich",
    depCode: "LHR",
    depName: "London Heathrow Airport",
    depCity: "London",
    arrCode: "ZRH",
    arrName: "Zurich Airport",
    arrCity: "Zurich",
    depTime: "08:45",
    arrTime: "11:35",
    duration: "1h 50m"
  },
  {
    airline: "Lufthansa",
    flightNumber: "LH1112",
    title: "Frankfurt to Madrid",
    depCode: "FRA",
    depName: "Frankfurt Airport",
    depCity: "Frankfurt",
    arrCode: "MAD",
    arrName: "Adolfo Suárez Madrid-Barajas Airport",
    arrCity: "Madrid",
    depTime: "09:30",
    arrTime: "12:10",
    duration: "2h 40m"
  },
  {
    airline: "KLM",
    flightNumber: "KL1673",
    title: "Amsterdam to Barcelona",
    depCode: "AMS",
    depName: "Amsterdam Airport Schiphol",
    depCity: "Amsterdam",
    arrCode: "BCN",
    arrName: "Josep Tarradellas Barcelona-El Prat Airport",
    arrCity: "Barcelona",
    depTime: "10:15",
    arrTime: "12:35",
    duration: "2h 20m"
  },
  {
    airline: "Japan Airlines",
    flightNumber: "JL002",
    title: "Tokyo to San Francisco",
    depCode: "HND",
    depName: "Tokyo Haneda Airport",
    depCity: "Tokyo",
    arrCode: "SFO",
    arrName: "San Francisco International Airport",
    arrCity: "San Francisco",
    depTime: "17:00",
    arrTime: "10:30",
    duration: "9h 30m"
  }
]

export const AIRLINE_CARRIER_NAMES = {
  UX: "Air Europa",
  IB: "Iberia",
  VY: "Vueling",
  AF: "Air France",
  LH: "Lufthansa",
  BA: "British Airways",
  KL: "KLM",
  TP: "TAP Air Portugal",
  AZ: "ITA Airways",
  LX: "Swiss",
  OS: "Austrian Airlines",
  SN: "Brussels Airlines",
  SK: "Scandinavian Airlines",
  AY: "Finnair",
  FI: "Icelandair",
  FR: "Ryanair",
  U2: "easyJet",
  W6: "Wizz Air",
  DL: "Delta Air Lines",
  AA: "American Airlines",
  UA: "United Airlines",
  EK: "Emirates",
  QR: "Qatar Airways",
  TK: "Turkish Airlines",
  JL: "Japan Airlines",
  NH: "All Nippon Airways",
  SQ: "Singapore Airlines"
}

export const getAirlineName = (codeOrName) => {
  if (!codeOrName) return "Commercial Airline"
  const upper = String(codeOrName).trim().toUpperCase()
  return AIRLINE_CARRIER_NAMES[upper] || codeOrName
}

export const parseFlightDateTime = (dtStr, fallbackDate = "") => {
  if (!dtStr) return { date: fallbackDate, time: "10:00", displayTime: "--:--" }
  let clean = String(dtStr).trim()
  let datePart = fallbackDate
  let timePart = "10:00"

  if (clean.includes("T")) {
    const parts = clean.split("T")
    datePart = parts[0] || fallbackDate
    timePart = parts[1] ? parts[1].slice(0, 5) : "10:00"
  } else if (clean.includes(" ")) {
    const parts = clean.split(" ")
    const dateSegment = parts[0]
    timePart = parts[1] ? parts[1].slice(0, 5) : "10:00"
    if (dateSegment && dateSegment.includes("/")) {
      const [d, m, y] = dateSegment.split("/")
      if (y && m && d) datePart = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
    } else if (dateSegment && dateSegment.includes("-")) {
      datePart = dateSegment
    }
  } else if (clean.includes(":")) {
    timePart = clean.slice(0, 5)
  }

  return { date: datePart, time: timePart, displayTime: timePart }
}

// Interactive Airport Autocomplete Input Component
export function AirportAutocompleteInput({ value, onChange, onSelectAirport, placeholder = "Search airport by code or city...", style }) {
  const [query, setQuery] = useState(value || "")
  const [isOpen, setIsOpen] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const wrapperRef = useRef(null)

  useEffect(() => {
    setQuery(value || "")
  }, [value])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const matches = useMemo(() => {
    if (!query || query.trim().length === 0) return []
    const q = query.trim().toLowerCase()
    return AIRPORTS_DATABASE.filter(a => 
      a.code.toLowerCase().includes(q) ||
      a.name.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q) ||
      a.country.toLowerCase().includes(q)
    ).slice(0, 8)
  }, [query])

  return (
    <div ref={wrapperRef} style={{ position: "relative", width: "100%" }}>
      <div style={{ position: "relative" }}>
        <input
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            const val = e.target.value
            setQuery(val)
            onChange?.(val)
            setIsOpen(true)
          }}
          onFocus={() => {
            setIsFocused(true)
            if (query && query.trim().length > 0) setIsOpen(true)
          }}
          onBlur={() => setIsFocused(false)}
          style={{
            width: "100%",
            height: 38,
            padding: "0 28px 0 12px",
            border: isFocused ? "1.5px solid #2563EB" : "1.5px solid #E5E7EB",
            borderRadius: 6,
            fontSize: "0.88rem",
            boxSizing: "border-box",
            outline: "none",
            background: "#fff",
            color: "#111827",
            fontFamily: "inherit",
            ...style
          }}
        />
        {query ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setQuery("")
              onChange?.("")
              setIsOpen(false)
            }}
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              background: "transparent",
              border: "none",
              color: "#9CA3AF",
              cursor: "pointer",
              fontSize: "0.78rem",
              padding: 2,
              lineHeight: 1
            }}
            title="Clear"
          >
            <X size={13} />
          </button>
        ) : null}
      </div>

      {isOpen && matches.length > 0 && (
        <div style={{
          position: "absolute",
          top: "100%",
          left: 0,
          right: 0,
          background: "#fff",
          border: "1px solid #E2E8F0",
          borderRadius: 8,
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08)",
          zIndex: 1200,
          marginTop: 4,
          maxHeight: 250,
          overflowY: "auto"
        }}>
          {matches.map(airport => (
            <div
              key={airport.code}
              onMouseDown={(e) => {
                e.preventDefault()
                setQuery(airport.code)
                onSelectAirport?.(airport)
                setIsOpen(false)
              }}
              style={{
                padding: "8px 12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                borderBottom: "1px solid #F1F5F9",
                transition: "background 0.15s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = "#EFF6FF"}
              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span style={{
                  background: "#1E293B",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.75rem",
                  padding: "2px 6px",
                  borderRadius: 4,
                  letterSpacing: "0.05em",
                  flexShrink: 0
                }}>
                  {airport.code}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#1E293B", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                    {airport.name}
                  </div>
                  <div style={{ fontSize: "0.72rem", color: "#64748B" }}>
                    {airport.city}, {airport.country}
                  </div>
                </div>
              </div>
              <span style={{ fontSize: "0.72rem", color: "#2563EB", fontWeight: 600, flexShrink: 0 }}>Select</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Common Editor & Sidebar Styles (defined at module level to guarantee stable references and prevent input unmounting)
export const sidebarInputStyle = {
  width: "100%", height: 42, padding: "0 14px", border: "1.5px solid #E5E7EB",
  borderRadius: 8, fontFamily: "inherit", fontSize: "0.88rem", color: "#374151",
  outline: "none", background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
}

export const fieldLabelStyle = {
  display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#4B5563", marginBottom: 6
}

export const twoColGridStyle = {
  display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12
}

export const hideToggleStyle = {
  float: "right", color: "#2563EB", cursor: "pointer", fontSize: "0.72rem", fontWeight: 500
}

export const searchBtnStyle = {
  width: "100%", height: 40, border: "1.5px solid #E5E7EB", borderRadius: 8,
  background: "#F9FAFB", color: "#374151", fontWeight: 600, fontSize: "0.85rem",
  cursor: "pointer", outline: "none", display: "flex", alignItems: "center", justifyContent: "center",
  transition: "background 0.2s"
}

export const iconBtnStyle = {
  width: 32, height: 32, borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff",
  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  color: "#6B7280", transition: "background 0.2s"
}

// LocationSearchInput with Google Maps / OpenStreetMap Nominatim search, declared outside component to preserve DOM focus
// Suggestions come from OpenStreetMap, so the box never promises "Google Maps".
export function LocationSearchInput({ value, onChange, onSelectPlace, placeholder = "Search an address or place…", style = {}, inputId }) {
  const [query, setQuery] = useState(value || "")
  const [results, setResults] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const wrapperRef = useRef(null)
  const debounceTimerRef = useRef(null)

  useEffect(() => {
    if (value !== undefined && value !== query) {
      setQuery(value || "")
    }
  }, [value])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSearch = (text) => {
    setQuery(text)
    onChange(text)
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    if (!text || text.trim().length < 2) {
      setResults([])
      setIsOpen(false)
      return
    }

    debounceTimerRef.current = setTimeout(async () => {
      setLoading(true)
      // Nominatim via the shared, queued + cached geocoder (no request per keystroke).
      try {
        const found = await searchPlaces(text, { limit: 5 })
        const combined = found.map(f => ({ display_name: f.displayName, name: f.name, lat: f.lat, lon: f.lng, type: f.type }))
        setResults(combined)
        setIsOpen(combined.length > 0)
      } catch {
        setResults([])
        setIsOpen(false)
      } finally {
        setLoading(false)
      }
    }, 600)
  }

  const handleSelect = (item) => {
    const selectedAddress = item.display_name || item.name || query
    setQuery(selectedAddress)
    onChange(selectedAddress)
    if (onSelectPlace) {
      onSelectPlace({
        address: selectedAddress,
        name: item.name || (item.display_name ? item.display_name.split(",")[0].trim() : ""),
        lat: item.lat,
        lon: item.lon,
      })
    }
    setIsOpen(false)
  }

  return (
    <div ref={wrapperRef} style={{ position: "relative", width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
        <input
          id={inputId}
          value={query}
          onChange={e => handleSearch(e.target.value)}
          onFocus={() => { if (results.length > 0) setIsOpen(true) }}
          style={{ ...sidebarInputStyle, paddingRight: 64, ...style }}
          placeholder={placeholder}
        />
        <div style={{ position: "absolute", right: 8, display: "flex", alignItems: "center", gap: 4 }}>
          {loading && <Loader2 size={13} className="animate-spin" style={{ color: "#9CA3AF" }} />}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("")
                onChange("")
                setResults([])
                setIsOpen(false)
              }}
              style={{ background: "transparent", border: "none", color: "#9CA3AF", cursor: "pointer", padding: "2px 4px", fontSize: "0.85rem" }}
              title="Clear address"
            >
              <X size={14} />
            </button>
          )}
          {query && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
              target="_blank"
              rel="noreferrer"
              style={{ color: "#2563EB", display: "flex", alignItems: "center", padding: "2px 4px" }}
              title="View on Google Maps"
            >
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>

      {isOpen && results.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1.5px solid #CBD5E1",
            borderRadius: 8,
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15), 0 8px 10px -6px rgba(0,0,0,0.06)",
            zIndex: 9999,
            maxHeight: 220,
            overflowY: "auto"
          }}
        >
          {results.map((r, i) => {
            const parts = (r.display_name || "").split(",")
            const mainName = parts[0]
            const subName = parts.slice(1).join(",").trim()
            return (
              <div
                key={i}
                onClick={() => handleSelect(r)}
                style={{
                  padding: "8px 12px",
                  cursor: "pointer",
                  borderBottom: i < results.length - 1 ? "1px solid #F1F5F9" : "none",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  fontSize: "0.82rem",
                  transition: "background 0.15s"
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#EFF6FF"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <MapPin size={15} style={{ marginTop: 2, flexShrink: 0, color: "#2563EB" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: "#1E293B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {mainName}
                  </div>
                  {subName && (
                    <div style={{ color: "#64748B", fontSize: "0.75rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {subName}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// Helper to get default sections with dynamic title and matching architectural images
export const getDefaultSections = (itineraryName = "", destination = "") => {
  const hasRealName = !isPlaceholderItineraryName(itineraryName)
  const cleanName = hasRealName ? itineraryName.trim() : "Custom Architectural Itinerary"
  const coverPhoto = resolveDestinationPhoto(hasRealName ? cleanName : "") || resolveDestinationPhoto(destination) || ARCHITECTURAL_IMAGE_PALETTE[0]
  const destLabel = destination || (hasRealName && resolveDestinationPhoto(cleanName) ? cleanName : "")
  // Texts only mention the trip when it has a real name or destination, so a new
  // "Untitled Itinerary" never ends up with "…for Untitled Itinerary" frozen in.
  const subject = destLabel || (hasRealName ? cleanName : "")

  return [
    {
      id: "sec-title",
      type: "title",
      title: hasRealName ? cleanName.toUpperCase() : "UNTITLED ITINERARY",
      subtitle: destLabel ? `Architectural Journey · ${destLabel}` : "Itinerary Overview",
      headline: subject
        ? `Welcome to your curated architectural journey for ${subject}. Featuring specialized architect guidance, landmark explorations, and exclusive access.`
        : "Welcome to your curated architectural journey. Featuring specialized architect guidance, landmark explorations, and exclusive access.",
      image: coverPhoto,
      items: []
    },
    {
      id: "sec-overview",
      type: "overview",
      title: "AT A GLANCE",
      subtitle: "Overview & Highlights",
      headline: subject ? `Explore the dynamic route and key highlights across ${subject}.` : "Explore the route and key highlights of this journey.",
      // The itinerary's own cover (neutral architecture photo when it has none),
      // not a fixed Tokyo stock photo.
      image: coverPhoto
    },
    {
      id: "sec-map",
      type: "map",
      title: "ROUTE MAP",
      subtitle: "Geographical Route",
      headline: subject ? `Explore the geographical itinerary and site visits planned for ${subject}.` : "",
      image: ARCHITECTURAL_IMAGE_PALETTE[2 % ARCHITECTURAL_IMAGE_PALETTE.length],
      // Only a real destination becomes a route point (never the itinerary name).
      locations: destLabel ? [{ id: "loc-1", text: destLabel }] : [],
      mapZoom: 12
    },
    {
      id: "sec-day1",
      type: "content",
      title: `DAY 1 - ARRIVAL & ${destLabel ? destLabel.toUpperCase() : "ORIENTATION"}`,
      subtitle: subject ? `Welcome to ${subject}` : "Arrival",
      headline: `Kickstart your architectural journey with hotel check-in, orientation briefing, and panoramic site visits.`,
      image: ARCHITECTURAL_IMAGE_PALETTE[3 % ARCHITECTURAL_IMAGE_PALETTE.length],
      items: [
        {
          id: "item-d1-hotel",
          type: "accommodation",
          title: "Boutique Design Hotel Check-in",
          description: "Check in to our centrally located architectural boutique hotel. Welcome briefing and distribution of materials."
        },
        {
          id: "item-d1-walk",
          type: "activity",
          title: "Architectural Orientation Walk",
          description: "Guided exploratory walk through landmark districts, studying urban fabric and contemporary interventions."
        }
      ]
    },
    {
      id: "sec-whats-included",
      type: "whatsIncluded",
      title: "WHAT'S INCLUDED",
      subtitle: "Costs, Inclusions & Exclusions",
      headline: "Review what is included in your booking cost and what is excluded.",
      image: ARCHITECTURAL_IMAGE_PALETTE[4 % ARCHITECTURAL_IMAGE_PALETTE.length],
      inclusions: [
        { id: "inc-1", text: "Expert architect tour leaders and curated site visits" },
        { id: "inc-2", text: "All museum and monument admission tickets in program" },
        { id: "inc-3", text: "Boutique 4-star accommodation on Bed & Breakfast basis" },
        { id: "inc-4", text: "Private coach transfers as per program" }
      ],
      exclusions: [
        { id: "exc-1", text: "International flights" },
        { id: "exc-2", text: "Personal travel insurance" }
      ],
      items: []
    },
    {
      id: "sec-pricing",
      type: "pricing",
      title: "PRICING & DETAILS",
      subtitle: "Rates & Inclusions",
      headline: "Transparent architectural journey pricing with expert guidance and premium hotel stays.",
      image: ARCHITECTURAL_IMAGE_PALETTE[5 % ARCHITECTURAL_IMAGE_PALETTE.length],
      items: []
    },
    {
      id: "sec-about-us",
      type: "aboutUs",
      title: "ABOUT US",
      subtitle: "Artchitectours Guides & Expertise",
      headline: "Founded and directed by architects, Artchitectours has curated educational architectural travel and cultural seminars across 5 continents since 2004.",
      image: ARCHITECTURAL_IMAGE_PALETTE[6 % ARCHITECTURAL_IMAGE_PALETTE.length],
      items: []
    }
  ]
}

const ALL_ICONS_BY_CATEGORY = {
  Activity: [
    { name: "camera" },
    { name: "binoculars" },
    { name: "ticket" },
    { name: "bicycle" },
    { name: "users" },
    { name: "ski" },
    { name: "attraction" },
    { name: "graduation" },
    { name: "golf" },
    { name: "pray" },
    { name: "music" },
    { name: "soccer" },
    { name: "football" },
    { name: "hiking" },
    { name: "mountain" },
    { name: "chef" },
    { name: "yoga" },
    { name: "spa" },
    { name: "beach" },
    { name: "swimming" },
    { name: "snorkeling" },
    { name: "surfing" },
    { name: "kayaking" },
    { name: "boat" },
    { name: "leaf" },
    { name: "sledding" },
    { name: "campfire" },
    { name: "palette" },
    { name: "dumbbell" },
    { name: "archery" },
    { name: "horse" },
    { name: "running" }
  ],
  General: [
    { name: "compass" },
    { name: "book" },
    { name: "location" },
    { name: "weather" },
    { name: "check" },
    { name: "x" },
    { name: "info" },
    { name: "warning" },
    { name: "megaphone" },
    { name: "lightbulb" },
    { name: "userCircle" },
    { name: "accessibility" },
    { name: "mail" },
    { name: "facebook" },
    { name: "instagram" },
    { name: "whatsapp" }
  ],
  Accommodation: [
    { name: "bed" },
    { name: "home" },
    { name: "building" },
    { name: "tent" }
  ],
  Meal: [
    { name: "utensils" },
    { name: "riceBowl" },
    { name: "coffee" },
    { name: "wine" },
    { name: "cocktail" },
    { name: "beer" },
    { name: "pizza" },
    { name: "burger" }
  ],
  Transport: [
    { name: "car" },
    { name: "bus" },
    { name: "train" },
    { name: "ship" },
    { name: "taxi" },
    { name: "motorcycle" },
    { name: "helicopter" },
    { name: "path" }
  ],
  Flight: [
    { name: "airplane" },
    { name: "takeoff" },
    { name: "landing" },
    { name: "globe" }
  ]
}

export default function ItineraryEditor({ itinerary, onClose, currentUser }) {
  const { t } = useLanguage()
  const LOCAL_KEY = `artch_itinerary_doc_${itinerary.id}`

  // Which copy to open (client 2.3): the server copy, unless this browser holds
  // changes whose save failed and the server has not changed since (same
  // updated_at as when those changes were made). An older local copy never
  // replaces a newer server copy.
  const initialSourceRef = useRef(null)
  if (!initialSourceRef.current) {
    let source = { description: itinerary.description, name: itinerary.name, restored: false }
    try {
      const local = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null")
      if (local && local.description && local.description !== itinerary.description && local.pending !== false) {
        const base = local.pending === true ? local.base_updated_at : local.updated_at
        if (!itinerary.updated_at || (base && base === itinerary.updated_at)) {
          source = { description: local.description, name: local.name || itinerary.name, restored: true }
        }
      }
    } catch {}
    initialSourceRef.current = source
  }

  // Parse initial sections
  const getInitialSections = useCallback(() => {
    try {
      const rawData = initialSourceRef.current.description

      if (rawData) {
        const parsed = typeof rawData === "string" ? JSON.parse(rawData) : rawData
        if (Array.isArray(parsed) && parsed.length > 0) {
          const cleanName = (itinerary.name && itinerary.name.trim()) ? itinerary.name.trim() : "Custom Architectural Itinerary"
          const dest = itinerary.destination || (resolveDestinationPhoto(cleanName) ? cleanName : "")
          const coverPhoto = resolveDestinationPhoto(cleanName) || resolveDestinationPhoto(dest) || ARCHITECTURAL_IMAGE_PALETTE[0]

          return parsed.map((sec, idx) => {
            const isFirst = idx === 0 || sec.id === "sec-title" || sec.type === "title"
            let secTitle = sec.title
            if (!secTitle || secTitle === "TITLE" || (isFirst && secTitle.toLowerCase() === "untitled itinerary" && !isPlaceholderItineraryName(cleanName))) {
              secTitle = cleanName.toUpperCase()
            }
            let secSubtitle = stripPlaceholderText(sec.subtitle)
            if (!secSubtitle || secSubtitle === "Itinerary Cover") {
              secSubtitle = isFirst ? (dest ? `Architectural Journey · ${dest}` : "Itinerary Overview") : secSubtitle
            }
            let secImg = sec.image
            if (!secImg || secImg === "/heroes/hero-booking.jpg" || secImg.includes("hero-booking.jpg")) {
              secImg = (isFirst ? coverPhoto : null) || resolveDestinationPhoto(sec.title) || ARCHITECTURAL_IMAGE_PALETTE[idx % ARCHITECTURAL_IMAGE_PALETTE.length]
            }

            // Guarantee unique, stable IDs for all locations in map sections
            const cleanLocations = (sec.locations || []).map((loc, lIdx) => {
              if (typeof loc === "string") {
                return { id: `loc-${idx}-${lIdx}-${Math.random().toString(36).substring(2, 7)}`, text: loc }
              }
              return {
                ...loc,
                id: loc.id || `loc-${idx}-${lIdx}-${Math.random().toString(36).substring(2, 7)}`,
                text: loc.text || ""
              }
            })

            return {
              ...sec,
              id: sec.id || `sec-${idx}-${Math.random().toString(36).substring(2, 9)}`,
              title: secTitle,
              subtitle: secSubtitle,
              headline: stripPlaceholderText(sec.headline),
              image: secImg,
              locations: cleanLocations
            }
          })
        }
      }
    } catch (e) {
      console.warn("No serialized itinerary sections found, generating default sections.")
    }
    return getDefaultSections(itinerary.name || "", itinerary.destination || "")
  }, [itinerary])

  const initialSectionsRef = useRef(null)
  if (!initialSectionsRef.current) initialSectionsRef.current = getInitialSections()

  const [sections, setSections] = useState(() => initialSectionsRef.current)
  const [title, setTitle] = useState(initialSourceRef.current.name || itinerary.name || "Untitled Itinerary")
  const [activeTab, setActiveTab] = useState("itinerary") // "outline" or "itinerary"
  const [saveStatus, setSaveStatus] = useState("Saved") // "Saving..." | "Saved" | "Unsaved" | "Error"

  // Interactive View Modes & Modals State
  const [viewMode, setViewMode] = useState("desktop") // "desktop" | "mobile"
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState(null)

  // Itinerary Settings & Metadata
  const [itineraryStatus, setItineraryStatus] = useState(itinerary.status || "Draft")
  const [customerName, setCustomerName] = useState(itinerary.customer_name || "")
  const [customerEmail, setCustomerEmail] = useState(itinerary.customer_email || "")
  const [currency, setCurrency] = useState(itinerary.currency || "EUR")
  const [connectedTripId, setConnectedTripId] = useState(itinerary.trip_id || "")
  const [availableTrips, setAvailableTrips] = useState([])
  const [copiedLink, setCopiedLink] = useState(false)
  const [brochureVersion, setBrochureVersion] = useState("full") // "full" | "compact"
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)
  const [isConvertingToTrip, setIsConvertingToTrip] = useState(false)

  // Feedback Data State
  const [feedbackList, setFeedbackList] = useState(() => {
    try {
      if (itinerary.feedback_data) {
        const parsed = typeof itinerary.feedback_data === "string" ? JSON.parse(itinerary.feedback_data) : itinerary.feedback_data
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {}
    return [
      { id: "f1", author: "Architect Guide", role: "Architect", text: "Verified Day 1 itinerary. Added private group architectural notes.", date: new Date().toISOString() }
    ]
  })
  const [newFeedbackText, setNewFeedbackText] = useState("")
  const [newFeedbackRole, setNewFeedbackRole] = useState("Admin")

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3000)
  }

  useEffect(() => {
    tripsApi.list().then(setAvailableTrips).catch(() => setAvailableTrips([]))
  }, [])

  // Trip type of the trip created by "Create trip": an Open trip whose dates
  // are added in the wizard, or a Catalogue trip (never has dates).
  const [convertTripType, setConvertTripType] = useState("oneTime")

  // Itinerary → Trip: build a DRAFT trip from this itinerary (texts, days,
  // photos per day, inclusions, highlights, hotels, prices), link the
  // itinerary to it and open it in the trip wizard to finish it.
  const handleConvertToTrip = async () => {
    if (isConvertingToTrip) return
    setIsConvertingToTrip(true)
    try {
      const draft = itineraryToTripDraft(sections, title, {
        itineraryId: itinerary.id,
        tripOffered: convertTripType,
        currency: currency || "EUR",
      })
      const tripId = await useTripsStore.getState().createTripFromItinerary(draft)
      if (!tripId) return
      setConnectedTripId(tripId)
      await itineraryDocsApi.update(itinerary.id, {
        name: title,
        description: JSON.stringify(sections),
        trip_id: tripId,
        currency: currency || "EUR",
      })
      window.location.assign(`/edit-trip/${tripId}`)
    } catch (err) {
      console.error("Convert itinerary to trip failed:", err)
      showToast("Could not create the trip — please try again.")
    } finally {
      setIsConvertingToTrip(false)
    }
  }

  const handleSaveSettings = async () => {
    try {
      const payload = {
        name: title,
        status: itineraryStatus,
        customer_name: customerName,
        customer_email: customerEmail,
        currency,
        trip_id: connectedTripId || null,
        description: JSON.stringify(sections)
      }
      await itineraryDocsApi.update(itinerary.id, payload)
      try {
        localStorage.setItem(`artch_itinerary_doc_${itinerary.id}`, JSON.stringify({
          ...itinerary,
          ...payload
        }))
      } catch {}
      showToast("Itinerary settings saved successfully!")
      setIsSettingsModalOpen(false)
    } catch (e) {
      console.error("Save settings error:", e)
      try {
        localStorage.setItem(`artch_itinerary_doc_${itinerary.id}`, JSON.stringify({
          ...itinerary,
          name: title,
          status: itineraryStatus,
          customer_name: customerName,
          customer_email: customerEmail,
          currency,
          trip_id: connectedTripId || null,
          description: JSON.stringify(sections)
        }))
      } catch {}
      showToast("Settings updated locally.")
      setIsSettingsModalOpen(false)
    }
  }

  const handleAddFeedback = async () => {
    if (!newFeedbackText.trim()) return
    const entry = {
      id: "f-" + Date.now(),
      author: newFeedbackRole === "Admin" ? (currentUser?.full_name || "Admin") : newFeedbackRole === "Client" ? (customerName || "Client") : "Architect Guide",
      role: newFeedbackRole,
      text: newFeedbackText.trim(),
      // ISO timestamp, shown as DD/MM/YYYY HH:mm (older entries keep their text)
      date: new Date().toISOString()
    }
    const nextList = [entry, ...feedbackList]
    setFeedbackList(nextList)
    setNewFeedbackText("")
    showToast("Feedback comment added!")
    try {
      await itineraryDocsApi.update(itinerary.id, {
        feedback_data: JSON.stringify(nextList)
      }).catch(() => {})
    } catch {}
  }

  const shareUrl = `${window.location.origin}/i/${itinerary.id}`

  const handleCopyShareLink = () => {
    try {
      navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      showToast("Share link copied to clipboard!")
      setTimeout(() => setCopiedLink(false), 2500)
    } catch {
      showToast("Share link copied!")
    }
  }

  const handleDownloadBrochure = (version = brochureVersion) => {
    try {
      setIsGeneratingPdf(true)
      const connectedTrip = availableTrips.find(t => String(t.id) === String(connectedTripId)) || null
      const filename = generateAndDownloadBrochurePdf({
        itinerary: {
          ...itinerary,
          name: title,
          currency,
          destination: itinerary.destination
        },
        sections,
        version,
        shareUrl,
        customerEmail,
        currentUser,
        connectedTrip
      })
      showToast(`Brochure ${filename} prepared! Save as PDF from print dialog.`)
    } catch (err) {
      console.error("PDF generation failed:", err)
      showToast("Failed to generate PDF brochure.")
    } finally {
      setTimeout(() => setIsGeneratingPdf(false), 800)
    }
  }

  // Active editors
  const [editingSection, setEditingSection] = useState(null) // section object
  const [editingItemSectionId, setEditingItemSectionId] = useState(null)
  const [editingItemIndex, setEditingItemIndex] = useState(null) // index inside section.items
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false)
  const [insertAfterIndex, setInsertAfterIndex] = useState(null)
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false)
  const [activeMapLocations, setActiveMapLocations] = useState({})
  const [libraryBlocks, setLibraryBlocks] = useState([])
  const [librarySearch, setLibrarySearch] = useState("")
  const [itemSearch, setItemSearch] = useState("")
  const [loadingLibrary, setLoadingLibrary] = useState(false)
  // Media picker (client 2.7): { target: "section" | "item", secId, itemId, multiple }
  const [mediaPicker, setMediaPicker] = useState(null)
  const uploadLimits = useUploadLimits()

  const fetchLibraryBlocks = useCallback(async () => {
    setLoadingLibrary(true)
    try {
      // Untranslated content: a block is inserted in the itinerary's own language.
      const data = await libraryBlocksApi.listSource()
      setLibraryBlocks(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error("Failed to fetch library blocks:", e)
    } finally {
      setLoadingLibrary(false)
    }
  }, [])

  useEffect(() => {
    if (isAddSectionModalOpen || isAddItemModalOpen) {
      fetchLibraryBlocks()
    }
  }, [isAddSectionModalOpen, isAddItemModalOpen, fetchLibraryBlocks])

  const parseBlockContent = (block) => {
    try {
      if (block.content) {
        const parsed = typeof block.content === "string" ? JSON.parse(block.content) : block.content
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed
        return { headline: block.content }
      }
    } catch {
      return { headline: block.content }
    }
    return {}
  }

  const SECTION_TYPES_FROM_LIBRARY = ["content", "map", "whatsIncluded", "overview", "pricing", "aboutUs"]

  const insertLibraryBlock = (block) => {
    const blockData = parseBlockContent(block)

    const clonedItems = (blockData.items || []).map(item => ({
      ...item,
      id: "item-" + Math.random().toString(36).substring(2, 9),
    }))

    const nextIdx = sections.length
    const fallbackImage = ARCHITECTURAL_IMAGE_PALETTE[nextIdx % ARCHITECTURAL_IMAGE_PALETTE.length]
    const sectionType = SECTION_TYPES_FROM_LIBRARY.includes(blockData.type) ? blockData.type : "content"

    const newSection = {
      id: "sec-" + Math.random().toString(36).substring(2, 9),
      type: sectionType,
      title: blockData.title || block.name || "Library Block",
      subtitle: stripPlaceholderText(blockData.subtitle || ""),
      headline: stripPlaceholderText(blockData.headline || ""),
      image: blockData.image || fallbackImage,
      items: clonedItems,
    }
    // A map saved to the library keeps its route points (with their coordinates) and zoom (client 2.6).
    if (Array.isArray(blockData.locations)) newSection.locations = cloneWithNewIds(blockData.locations, "loc")
    else if (sectionType === "map") newSection.locations = []
    if (blockData.mapZoom) newSection.mapZoom = blockData.mapZoom
    if (Array.isArray(blockData.inclusions)) newSection.inclusions = cloneWithNewIds(blockData.inclusions, "inc")
    if (Array.isArray(blockData.exclusions)) newSection.exclusions = cloneWithNewIds(blockData.exclusions, "exc")

    const nextSections = [...sections]
    if (insertAfterIndex !== null && insertAfterIndex !== undefined && insertAfterIndex >= 0 && insertAfterIndex < nextSections.length) {
      nextSections.splice(insertAfterIndex + 1, 0, newSection)
    } else {
      nextSections.push(newSection)
    }

    updateState(renumberDaySections(nextSections))
    setIsAddSectionModalOpen(false)
    setInsertAfterIndex(null)
    setEditingSection(newSection)
    setEditingItemIndex(null)
    setEditingItemSectionId(null)

    setTimeout(() => {
      document.getElementById(newSection.id)?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 120)
  }

  // Insert the items of a library block into the section being edited ("Add item" search).
  const insertLibraryItems = (block, onlyItemId = null) => {
    const secId = editingItemSectionId
    if (!secId) return
    const blockData = parseBlockContent(block)
    const source = (blockData.items || []).filter(it => !onlyItemId || it.id === onlyItemId)
    if (source.length === 0) {
      showToast("This library block has no items to insert.")
      return
    }
    const cloned = source.map(it => ({ ...it, id: "item-" + Math.random().toString(36).substring(2, 9) }))
    let newIndex = 0
    applyUpdate(latest => latest.map(sec => {
      if (sec.id !== secId) return sec
      const items = [...(sec.items || []), ...cloned]
      newIndex = items.length - cloned.length
      return { ...sec, items }
    }))
    setEditingSection(null)
    setEditingItemIndex(newIndex)
    setIsAddItemModalOpen(false)
    setItemSearch("")
    showToast(`${cloned.length} item${cloned.length === 1 ? "" : "s"} added from "${block.name}"`)
  }

  const saveSectionToLibrary = async (sec) => {
    try {
      // Save the whole section (type, map points with coordinates, zoom,
      // inclusions…), not only title/texts/items, so it comes back identical.
      // eslint-disable-next-line no-unused-vars
      const { id, ...rest } = sec
      const payload = {
        ...rest,
        type: sec.type || "content",
        title: sec.title || "Untitled Block",
        subtitle: sec.subtitle || "",
        headline: sec.headline || "",
        image: sec.image || "",
        items: sec.items || [],
      }
      const blockType = sec.type === "map" ? "map" : sec.type === "whatsIncluded" ? "whatsIncluded" : (sec.items?.[0]?.type || "custom")
      await libraryBlocksApi.create({
        name: sec.title || "New Library Block",
        block_type: blockType,
        content: JSON.stringify(payload),
      })
      showToast(`"${sec.title || "Section"}" saved to your Library`)
    } catch (err) {
      console.error("Failed to save section to library:", err)
      alert("Failed to save section to Library: " + (err.message || "Unknown error"))
    }
  }

  const filteredLibraryBlocks = useMemo(() => {
    if (!librarySearch.trim()) return libraryBlocks
    const q = librarySearch.toLowerCase()
    return libraryBlocks.filter(b => (b.name || "").toLowerCase().includes(q) || (b.block_type || "").toLowerCase().includes(q))
  }, [libraryBlocks, librarySearch])

  useEffect(() => {
    if (window.location.search.includes("print=true")) {
      const timer = setTimeout(() => {
        handleDownloadBrochure("full")
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [])
  const [isMoreIconsOpen, setIsMoreIconsOpen] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const itemFileInputRef = useRef(null)
  const descriptionTextareaRef = useRef(null)
  const [itemImageUploading, setItemImageUploading] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showConnectTripSelector, setShowConnectTripSelector] = useState(false)
  const [isAiGenerating, setIsAiGenerating] = useState(false)

  // Latest sections/title for async callbacks (uploads, timers, unmount flush):
  // an upload that finishes after the admin typed something must not bring the
  // old text back (client 2.3).
  const sectionsRef = useRef(sections)
  const titleRef = useRef(title)
  sectionsRef.current = sections
  titleRef.current = title

  const setSectionImage = (secId, url) => {
    applyUpdate(latest => latest.map(s => (s.id === secId ? { ...s, image: url } : s)))
    setEditingSection(prev => (prev && prev.id === secId ? { ...prev, image: url } : prev))
  }

  const handleImageUpload = async (e) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    const targetId = editingSection?.id
    setUploadingImage(true)
    try {
      const res = await uploadImageFile(file)
      if (targetId) setSectionImage(targetId, res.url)
      showToast("Image uploaded")
    } catch (err) {
      console.error("Image upload failed:", err)
      alert(err.message || "Failed to upload image. Please try again.")
    } finally {
      setUploadingImage(false)
      if (input) input.value = ""
    }
  }

  // Undo/Redo history (one object so updates are atomic; capped at 150 steps)
  const [hist, setHist] = useState(() => ({ stack: [[initialSectionsRef.current, initialSourceRef.current.name || itinerary.name || "Untitled Itinerary"]], index: 0 }))
  const histRef = useRef(hist)
  histRef.current = hist
  const history = hist.stack
  const historyIndex = hist.index

  const updateState = (nextSections, nextTitle = titleRef.current) => {
    sectionsRef.current = nextSections
    titleRef.current = nextTitle
    setSections(nextSections)
    setTitle(nextTitle)
    setHist(h => {
      const stack = h.stack.slice(0, h.index + 1)
      stack.push([nextSections, nextTitle])
      const trimmed = stack.length > 150 ? stack.slice(stack.length - 150) : stack
      return { stack: trimmed, index: trimmed.length - 1 }
    })

    // Trigger auto-save
    autoSave(nextSections, nextTitle)
  }

  // Apply a change to the LATEST sections (safe from async callbacks).
  const applyUpdate = (fn, nextTitle) => {
    const next = fn(sectionsRef.current)
    if (!next || next === sectionsRef.current) return sectionsRef.current
    updateState(next, nextTitle === undefined ? titleRef.current : nextTitle)
    return next
  }

  const jumpToHistory = (idx) => {
    const h = histRef.current
    if (idx < 0 || idx >= h.stack.length) return
    const [s, ti] = h.stack[idx]
    setHist({ ...h, index: idx })
    sectionsRef.current = s
    titleRef.current = ti
    setSections(s)
    setTitle(ti)
    autoSave(s, ti)
  }
  const undo = () => jumpToHistory(histRef.current.index - 1)
  const redo = () => jumpToHistory(histRef.current.index + 1)
  const undoRef = useRef(undo)
  const redoRef = useRef(redo)
  undoRef.current = undo
  redoRef.current = redo

  // Ctrl/Cmd+Z / Ctrl+Y / Ctrl+Shift+Z undo the whole itinerary, except while
  // typing in a field, where the browser's own undo of that field applies
  // (client 2.3 / 2.11: undo must not restore map points while typing).
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const key = (e.key || "").toLowerCase()
      if (key !== "z" && key !== "y") return
      const el = e.target
      const tag = (el && el.tagName ? el.tagName : "").toLowerCase()
      if (tag === "input" || tag === "textarea" || tag === "select" || (el && el.isContentEditable)) return
      e.preventDefault()
      if (key === "z" && !e.shiftKey) undoRef.current()
      else redoRef.current()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const [isFlightSearchModalOpen, setIsFlightSearchModalOpen] = useState(false)
  const [flightSearchQuery, setFlightSearchQuery] = useState("")
  // Servivuelo live flight search state
  const [flightOrigin, setFlightOrigin] = useState("MAD")
  const [flightDestination, setFlightDestination] = useState("BCN")
  // Local date 14 days ahead (toISOString() is UTC and can be a day off)
  const [flightDate, setFlightDate] = useState(() => addDaysISO(todayISO(), 14))
  const [flightDirectOnly, setFlightDirectOnly] = useState(false)
  const [isSearchingServivuelo, setIsSearchingServivuelo] = useState(false)
  const [servivueloResults, setServivueloResults] = useState([])
  const [servivueloAlternatives, setServivueloAlternatives] = useState([])
  const [servivueloMessage, setServivueloMessage] = useState(null)
  const [servivueloError, setServivueloError] = useState(null)
  const [hasSearchedServivuelo, setHasSearchedServivuelo] = useState(false)
  const [flightModalTab, setFlightModalTab] = useState("live") // "live" | "presets"

  const handleSearchServivuelo = async (customOrig, customDest) => {
    const orig = ((customOrig || flightOrigin) || "").trim().toUpperCase()
    const dest = ((customDest || flightDestination) || "").trim().toUpperCase()
    if (!orig || orig.length !== 3) {
      alert("Please enter a valid 3-letter origin airport code (e.g. MAD, JFK, LHR).")
      return
    }
    if (!dest || dest.length !== 3) {
      alert("Please enter a valid 3-letter destination airport code (e.g. BCN, CDG, FRA).")
      return
    }
    if (orig === dest) {
      alert("Departure and arrival airports cannot be the same.")
      return
    }
    if (!flightDate) {
      alert("Please select a departure date.")
      return
    }

    if (customOrig) setFlightOrigin(customOrig)
    if (customDest) setFlightDestination(customDest)

    setIsSearchingServivuelo(true)
    setServivueloError(null)
    setServivueloMessage(null)
    setHasSearchedServivuelo(true)

    try {
      const payload = {
        legs: [{
          origin: orig,
          destination: dest,
          departure_date: flightDate
        }],
        one_way: true,
        direct_only: flightDirectOnly,
        low_cost: true,
        pax: { adults: 1 }
      }
      const data = await flightApi.searchServivuelo(payload)
      const list = Array.isArray(data?.flights) ? data.flights : []
      const alts = Array.isArray(data?.alternatives) ? data.alternatives : []
      setServivueloResults(list)
      setServivueloAlternatives(alts)
      setServivueloMessage(data?.message || null)
    } catch (err) {
      console.warn("Servivuelo live flight search notice:", err)
      setServivueloError(err.message || "Servivuelo provider is currently taking longer to respond. You can retry or pick a route from Popular Presets.")
      setServivueloResults([])
    } finally {
      setIsSearchingServivuelo(false)
    }
  }

  const handleSelectFlight = (flight) => {
    const targetSec = sections.find(s => s.id === editingItemSectionId)
    if (targetSec && editingItemIndex !== null) {
      const curItem = (targetSec.items || [])[editingItemIndex] || {}
      const nextItems = [...(targetSec.items || [])]

      const isServivuelo = Boolean(flight.flight_ref || flight.offer_id || flight.departure_time)

      let airline = ""
      let flightNumber = ""
      let depAirportCode = ""
      let depAirportName = ""
      let depDateStr = flightDate || ""
      let depTimeStr = "10:00"
      let arrAirportCode = ""
      let arrAirportName = ""
      let arrDateStr = flightDate || ""
      let arrTimeStr = "14:00"

      if (isServivuelo) {
        airline = getAirlineName(flight.airline)
        flightNumber = flight.flight_number || ""
        depAirportCode = (flight.origin || flightOrigin || "").toUpperCase()
        arrAirportCode = (flight.destination || flightDestination || "").toUpperCase()

        const depMatch = AIRPORTS_DATABASE.find(a => a.code.toUpperCase() === depAirportCode)
        depAirportName = depMatch ? `${depMatch.name} (${depMatch.city})` : `${depAirportCode} Airport`

        const arrMatch = AIRPORTS_DATABASE.find(a => a.code.toUpperCase() === arrAirportCode)
        arrAirportName = arrMatch ? `${arrMatch.name} (${arrMatch.city})` : `${arrAirportCode} Airport`

        const depParsed = parseFlightDateTime(flight.departure_time, flightDate)
        const arrParsed = parseFlightDateTime(flight.arrival_time, flightDate)
        depDateStr = depParsed.date
        depTimeStr = depParsed.time
        arrDateStr = arrParsed.date
        arrTimeStr = arrParsed.time
      } else {
        airline = flight.airline
        flightNumber = flight.flightNumber
        depAirportCode = flight.depCode
        depAirportName = `${flight.depName} (${flight.depCity})`
        arrAirportCode = flight.arrCode
        arrAirportName = `${flight.arrName} (${flight.arrCity})`
        depTimeStr = flight.depTime || "10:00"
        arrTimeStr = flight.arrTime || "14:00"
      }

      nextItems[editingItemIndex] = {
        ...curItem,
        title: `Flight: ${airline} ${flightNumber} (${depAirportCode} → ${arrAirportCode})`.trim(),
        airline,
        flightNumber,
        depAirportCode,
        depAirportName,
        depDate: depDateStr,
        depTime: depTimeStr,
        arrAirportCode,
        arrAirportName,
        arrDate: arrDateStr,
        arrTime: arrTimeStr
      }

      const nextSections = sections.map(s => s.id === editingItemSectionId ? { ...s, items: nextItems } : s)
      updateState(nextSections)
      saveNow(nextSections, title)
      showToast(`Flight ${airline} ${flightNumber} loaded!`)
      setIsFlightSearchModalOpen(false)
    }
  }
  const attachmentFileInputRef = useRef(null)
  const [isAttachmentUploading, setIsAttachmentUploading] = useState(false)

  // ── Saving (client 2.13) ──────────────────────────────────────────────────
  // Auto-save 600 ms after the last change; saves are serialised so an older
  // request can never land after a newer one. "Error" is shown when a save
  // fails (the copy is kept in this browser and retried by the next change or
  // the Save button). Leaving the page warns while anything is unsaved, and
  // leaving the editor inside the app flushes the pending save.
  const timerRef = useRef(null)
  const dirtyRef = useRef(Boolean(initialSourceRef.current.restored))
  const inFlightRef = useRef(0)
  const saveChainRef = useRef(Promise.resolve(true))
  const knownUpdatedAtRef = useRef(itinerary.updated_at || null)
  const connectedTripIdRef = useRef(connectedTripId)
  const currencyRef = useRef(currency)
  connectedTripIdRef.current = connectedTripId
  currencyRef.current = currency

  const buildSavePayload = (secs = sectionsRef.current, ttl = titleRef.current) => ({
    name: ttl,
    description: JSON.stringify(secs),
    trip_id: connectedTripIdRef.current || null,
    currency: currencyRef.current || "EUR"
  })

  const writeLocalCopy = (payload, pending) => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify({
        ...itinerary,
        ...payload,
        updated_at: knownUpdatedAtRef.current,
        base_updated_at: knownUpdatedAtRef.current,
        pending,
        local_saved_at: new Date().toISOString()
      }))
    } catch {}
  }

  const persist = (payload) => {
    const run = saveChainRef.current.catch(() => {}).then(async () => {
      inFlightRef.current += 1
      try {
        const res = await itineraryDocsApi.update(itinerary.id, payload)
        if (res && res.updated_at) knownUpdatedAtRef.current = res.updated_at
        writeLocalCopy(payload, false)
        return true
      } catch (e) {
        console.error("Itinerary save failed:", e)
        writeLocalCopy(payload, true)
        return false
      } finally {
        inFlightRef.current -= 1
      }
    })
    saveChainRef.current = run
    return run
  }

  const saveNow = async (updatedSections = sectionsRef.current, updatedTitle = titleRef.current) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setSaveStatus("Saving...")
    const ok = await persist(buildSavePayload(updatedSections, updatedTitle))
    if (ok) {
      if (!timerRef.current) {
        dirtyRef.current = false
        setSaveStatus("Saved")
      }
    } else {
      dirtyRef.current = true
      setSaveStatus("Error")
    }
    return ok
  }

  const autoSave = (updatedSections, updatedTitle) => {
    dirtyRef.current = true
    setSaveStatus("Saving...")
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      saveNow(sectionsRef.current, titleRef.current)
    }, 600)
  }

  const triggerAutoSave = (updatedSections = sectionsRef.current, updatedTitle = titleRef.current) => autoSave(updatedSections, updatedTitle)

  const hasUnsavedChanges = () => Boolean(timerRef.current) || dirtyRef.current || inFlightRef.current > 0

  // Browser reload / tab close / external link: warn while a save is pending.
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!hasUnsavedChanges()) return undefined
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
        persist(buildSavePayload())
      }
      e.preventDefault()
      e.returnValue = ""
      return ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Leaving the editor inside the app (browser Back, menu): flush the pending save.
  useEffect(() => () => {
    if (timerRef.current || dirtyRef.current) {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = null
      persist(buildSavePayload())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A copy restored from this browser (its earlier save failed) is saved right away.
  useEffect(() => {
    if (initialSourceRef.current.restored) {
      showToast("Restored changes from this browser that had not been saved yet")
      autoSave(sectionsRef.current, titleRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLeaveEditor = async () => {
    const ok = await saveNow(sectionsRef.current, titleRef.current)
    if (!ok && !window.confirm("Your latest changes could not be saved to the server (a copy is kept in this browser). Leave the editor anyway?")) return
    onClose()
  }

  // Update one item in the LATEST sections (async callbacks: uploads, pickers).
  const updateItemById = (secId, itemId, updates, fallbackIndex = null) => {
    applyUpdate(latest => latest.map(sec => {
      if (sec.id !== secId) return sec
      const items = (sec.items || []).map((it, idx) => {
        const match = itemId ? it.id === itemId : idx === fallbackIndex
        if (!match) return it
        return { ...it, ...(typeof updates === "function" ? updates(it) : updates) }
      })
      return { ...sec, items }
    }))
  }

  // Document attachment upload (client 2.8): the limit shown in the UI is the
  // server's (GET /upload/limits); a failed upload shows an error and never
  // embeds the file in the itinerary as a data: URL.
  const handleAttachmentFileUpload = async (e, secId, itemId, itemIndex) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    const problem = validateDocumentFile(file, uploadLimits)
    if (problem) {
      alert(problem)
      input.value = ""
      return
    }
    setIsAttachmentUploading(true)
    try {
      const res = await itineraryDocsApi.upload(file)
      const fileUrl = res && (res.url || res.fileUrl)
      if (!fileUrl) throw new Error("the server did not return a file address")
      const bytes = Number(res.size) || file.size
      updateItemById(secId, itemId, it => ({
        attachmentUrl: fileUrl,
        attachmentName: file.name,
        attachmentSize: formatFileSize(bytes),
        attachmentBytes: bytes,
        title: (!it.title || it.title === "Document Attachment" || it.title === "Attachment" || it.title === it.attachmentName) ? file.name : it.title,
      }), itemIndex)
      showToast(`Document "${file.name}" attached`)
    } catch (err) {
      console.error("Attachment upload error:", err)
      alert(`"${file.name}" could not be uploaded: ${err.message || "please try again."}`)
    } finally {
      setIsAttachmentUploading(false)
      if (attachmentFileInputRef.current) attachmentFileInputRef.current.value = ""
    }
  }

  const handleOpenOrDownloadAttachment = useCallback((rawUrl, rawName, forceDownload = false) => {
    if (!rawUrl) {
      showToast("No attachment file URL found.")
      return
    }

    const fileName = (rawName || "document").trim()
    const lowerName = fileName.toLowerCase()
    const isOfficeDoc = /\.(docx?|xlsx?|pptx?|csv)$/i.test(lowerName) || /application\/(vnd\.openxmlformats|msword|vnd\.ms-|csv)/i.test(String(rawUrl))
    const isPdf = /\.pdf$/i.test(lowerName) || (typeof rawUrl === "string" && (rawUrl.startsWith("data:application/pdf") || rawUrl.includes(".pdf")))
    const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(lowerName) || (typeof rawUrl === "string" && rawUrl.startsWith("data:image/"))

    // Resolve relative backend uploads path
    let url = rawUrl
    if (typeof url === "string" && !url.startsWith("data:")) url = resolveUploadUrl(url)

    // 1. DATA URL HANDLING (avoids browser "about:blank#blocked" security block)
    if (typeof url === "string" && url.startsWith("data:")) {
      try {
        const parts = url.split(",")
        const mimeMatch = parts[0].match(/:(.*?);/)
        const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream"
        const bstr = atob(parts[1])
        let n = bstr.length
        const u8arr = new Uint8Array(n)
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n)
        }
        const blob = new Blob([u8arr], { type: mimeType })
        const blobUrl = URL.createObjectURL(blob)

        // For natively previewable formats (PDF or image) when Preview is requested:
        if (!forceDownload && (isPdf || isImage) && !isOfficeDoc) {
          const win = window.open(blobUrl, "_blank", "noopener,noreferrer")
          if (!win) {
            // Popup blocked by browser: fallback to direct download
            const a = document.createElement("a")
            a.href = blobUrl
            a.download = fileName
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
          }
        } else {
          // Direct download request, or Office file (.docx, .xlsx, .pptx) that browsers cannot display inline:
          const a = document.createElement("a")
          a.href = blobUrl
          a.download = fileName
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          if (isOfficeDoc && !forceDownload) {
            showToast(`Downloading "${fileName}" to open in Word/Office`)
          }
        }

        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
        return
      } catch (err) {
        console.error("Error processing attachment data URL:", err)
        showToast("Failed to process attachment.")
        return
      }
    }

    // 2. REMOTE / HTTP URL HANDLING
    if (forceDownload || isOfficeDoc) {
      // Trigger download using an anchor tag
      const a = document.createElement("a")
      a.href = url
      a.download = fileName
      a.target = "_blank"
      a.rel = "noopener noreferrer"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      if (isOfficeDoc && !forceDownload) {
        showToast(`Downloading "${fileName}" to open in Word/Office`)
      }
    } else {
      window.open(url, "_blank", "noopener,noreferrer")
    }
  }, [showToast])

  // Filtered popular flight routes for flight search modal
  const filteredFlightRoutes = useMemo(() => {
    if (!flightSearchQuery.trim()) return POPULAR_FLIGHT_ROUTES
    const q = flightSearchQuery.trim().toLowerCase()
    return POPULAR_FLIGHT_ROUTES.filter(r => 
      r.airline.toLowerCase().includes(q) ||
      r.flightNumber.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.depCode.toLowerCase().includes(q) ||
      r.depName.toLowerCase().includes(q) ||
      r.depCity.toLowerCase().includes(q) ||
      r.arrCode.toLowerCase().includes(q) ||
      r.arrName.toLowerCase().includes(q) ||
      r.arrCity.toLowerCase().includes(q)
    )
  }, [flightSearchQuery])

  // Date and time shown BEFORE the item description, DD/MM/YYYY. A "Hide" flag
  // hides the date only (time / duration stay), as on the traveller page and PDF.
  const renderItemDateTimeMeta = (item) => {
    if (!item) return null
    const when = (date, time, hideDate) => [hideDate ? "" : formatDate(date), (time || "").trim()].filter(Boolean).join(" ")
    const box = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, fontSize: "0.80rem", color: "#4B5563", marginBottom: 10, background: "#F8FAFC", padding: "5px 12px", borderRadius: 6, border: "1px solid #E2E8F0" }
    const dot = <span style={{ color: "#CBD5E1" }}>•</span>

    if (item.type === "flight" || item.type === "transport") {
      const dep = when(item.depDate, item.depTime, item.depHideDate)
      const arr = when(item.arrDate, item.arrTime, item.arrHideDate)
      if (!dep && !arr) return null
      const isFlight = item.type === "flight"
      return (
        <div style={box} data-testid="item-when">
          {dep && <span>{isFlight ? <PlaneTakeoff size={13} style={INLINE_ICON} /> : null}<strong style={{ color: "#1E293B" }}>{isFlight ? "Takeoff:" : "Departure:"}</strong> {dep}</span>}
          {dep && arr && dot}
          {arr && <span>{isFlight ? <PlaneLanding size={13} style={INLINE_ICON} /> : null}<strong style={{ color: "#1E293B" }}>{isFlight ? "Landing:" : "Arrival:"}</strong> {arr}</span>}
        </div>
      )
    }

    if (item.type === "lodging" || item.type === "accommodation") {
      const checkIn = when(item.checkInDate, item.checkInTime, item.checkInHideDate)
      const checkOut = when(item.checkOutDate, item.checkOutTime, item.checkOutHideDate)
      if (!checkIn && !checkOut) return null
      return (
        <div style={box} data-testid="item-when">
          {checkIn && <span><LogIn size={13} style={INLINE_ICON} /><strong style={{ color: "#1E293B" }}>Check in:</strong> {checkIn}</span>}
          {checkIn && checkOut && dot}
          {checkOut && <span><LogOut size={13} style={INLINE_ICON} /><strong style={{ color: "#1E293B" }}>Check out:</strong> {checkOut}</span>}
        </div>
      )
    }

    // Activity, Meal, and standard items
    const date = item.hideDate ? "" : formatDate(item.date)
    if (!date && !item.time && !item.duration) return null
    return (
      <div style={box} data-testid="item-when">
        {date && <span><Calendar size={13} style={INLINE_ICON} /><strong style={{ color: "#1E293B" }}>{date}</strong></span>}
        {item.time && <span><Clock size={13} style={INLINE_ICON} />{item.time}</span>}
        {item.duration && <span><Hourglass size={13} style={INLINE_ICON} />{item.duration}</span>}
      </div>
    )
  }

  // Section Operations
  const addSection = (sectionType) => {
    const nextIdx = sections.length
    const cleanName = (title && title.trim()) ? title.trim() : (itinerary.name || "")
    const hasRealName = !isPlaceholderItineraryName(cleanName)
    const matchedPhoto = resolveDestinationPhoto(hasRealName ? cleanName : "") || resolveDestinationPhoto(itinerary.destination)
    const dynamicImg = (sectionType === "title" ? matchedPhoto : null) || ARCHITECTURAL_IMAGE_PALETTE[nextIdx % ARCHITECTURAL_IMAGE_PALETTE.length]

    // No "Enter subtitle" / "Enter headline" placeholder texts are saved (client 2.10):
    // empty fields show a placeholder in the editor only.
    const defaultSec = {
      id: "sec-" + Math.random().toString(36).substring(2, 9),
      type: sectionType,
      title: sectionType === "map" ? "MAP" : (sectionType === "overview" ? "AT A GLANCE" : "NEW SECTION"),
      subtitle: "",
      headline: "",
      image: dynamicImg,
      items: []
    }
    if (sectionType === "map") {
      // Only a real destination becomes the first route point (never the itinerary name).
      defaultSec.locations = itinerary.destination
        ? [{ id: "loc-" + Math.random().toString(36).substring(2, 9), text: itinerary.destination }]
        : []
      defaultSec.mapZoom = 12
    }

    const nextSections = [...sections]
    if (insertAfterIndex !== null && insertAfterIndex !== undefined && insertAfterIndex >= 0 && insertAfterIndex < nextSections.length) {
      // Insert immediately below the triggered section, shifting subsequent sections down
      nextSections.splice(insertAfterIndex + 1, 0, defaultSec)
    } else {
      // Fallback: append to end if no target section was specified
      nextSections.push(defaultSec)
    }

    updateState(renumberDaySections(nextSections))
    setIsAddSectionModalOpen(false)
    setInsertAfterIndex(null)
    setEditingSection(defaultSec)
    setEditingItemIndex(null)
    setEditingItemSectionId(null)

    // Smoothly scroll the newly inserted section into view
    setTimeout(() => {
      document.getElementById(defaultSec.id)?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 120)
  }

  const cloneWithNewIds = (list, prefix) => (Array.isArray(list) ? list.map(x => (typeof x === "string" ? { id: `${prefix}-${Math.random().toString(36).substring(2, 9)}`, text: x } : { ...x, id: `${prefix}-${Math.random().toString(36).substring(2, 9)}` })) : list)

  const duplicateSection = (sec) => {
    const duplicated = {
      ...sec,
      id: "sec-" + Math.random().toString(36).substring(2, 9),
      title: `${sec.title} Copy`,
      items: (sec.items || []).map(item => ({
        ...item,
        id: "item-" + Math.random().toString(36).substring(2, 9)
      })),
      ...(sec.locations ? { locations: cloneWithNewIds(sec.locations, "loc") } : {}),
      ...(sec.inclusions ? { inclusions: cloneWithNewIds(sec.inclusions, "inc") } : {}),
      ...(sec.exclusions ? { exclusions: cloneWithNewIds(sec.exclusions, "exc") } : {}),
    }
    const idx = sections.findIndex(s => s.id === sec.id)
    const nextSections = [...sections]
    nextSections.splice(idx + 1, 0, duplicated)
    updateState(renumberDaySections(nextSections))
  }

  const deleteSection = (secId) => {
    if (confirm("Are you sure you want to delete this section?")) {
      updateState(renumberDaySections(sections.filter(s => s.id !== secId)))
      if (editingSection?.id === secId) setEditingSection(null)
    }
  }

  // Day sections (client 2.2; see isDaySection in features/itineraries/itineraryUtils):
  // a content section whose title starts with "DAY <n>" (or created as a day,
  // id "sec-day…"). ↑/↓ on a day swaps it with the previous/next DAY only, so a day
  // never jumps above the route map or below "What's included"; the first day
  // cannot go up and the last day cannot go down. Other sections move one step.
  // After every move / duplicate / delete the "DAY n" prefixes are renumbered
  // (the rest of each title is kept); items, photos and texts move with the day.
  const getMoveTarget = (list, idx, dir) => {
    const sec = list[idx]
    if (!sec) return -1
    if (isDaySection(sec)) {
      for (let j = idx + dir; j >= 0 && j < list.length; j += dir) {
        if (isDaySection(list[j])) return j
      }
      return -1
    }
    const target = idx + dir
    return target >= 0 && target < list.length ? target : -1
  }
  const canMoveSection = (idx, dir) => getMoveTarget(sections, idx, dir) !== -1

  const moveSection = (idx, dir) => {
    const targetIdx = getMoveTarget(sections, idx, dir)
    if (targetIdx === -1) return
    const nextSections = [...sections]
    const temp = nextSections[idx]
    nextSections[idx] = nextSections[targetIdx]
    nextSections[targetIdx] = temp
    updateState(renumberDaySections(nextSections))
    setTimeout(() => {
      document.getElementById(temp.id)?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 80)
  }

  const clearSection = (secId) => {
    if (confirm("Are you sure you want to clear this section's content?")) {
      const nextSections = sections.map(s => {
        if (s.id === secId) {
          return {
            ...s,
            subtitle: "",
            headline: "",
            image: "",
            items: [],
            inclusions: [],
            exclusions: []
          }
        }
        return s
      })
      updateState(nextSections)
      if (editingSection?.id === secId) {
        setEditingSection(nextSections.find(s => s.id === secId))
      }
    }
  }

  const duplicateItem = (secId, itemIdx) => {
    const nextSections = sections.map(s => {
      if (s.id === secId) {
        const nextItems = [...(s.items || [])]
        const targetItem = nextItems[itemIdx]
        const duplicated = {
          ...targetItem,
          id: "item-" + Math.random().toString(36).substring(2, 9),
          title: targetItem.title ? `${targetItem.title} Copy` : "Copy Item"
        }
        nextItems.splice(itemIdx + 1, 0, duplicated)
        return { ...s, items: nextItems }
      }
      return s
    })
    updateState(nextSections)
  }

  const clearItem = (secId, itemIdx) => {
    if (confirm("Are you sure you want to clear this item's content?")) {
      const nextSections = sections.map(s => {
        if (s.id === secId) {
          const nextItems = [...(s.items || [])]
          const currentItem = nextItems[itemIdx]
          nextItems[itemIdx] = {
            id: currentItem.id,
            type: currentItem.type,
            title: currentItem.title || `Untitled ${currentItem.type}`,
            icon: currentItem.icon,
            description: "",
            address: "",
            phone: "",
            website: "",
            checkInDate: "",
            checkInTime: "",
            checkOutDate: "",
            checkOutTime: "",
            roomType: "",
            airline: "",
            flightNumber: "",
            depAirportCode: "",
            depAirportName: "",
            depDate: "",
            depTime: "",
            arrAirportCode: "",
            arrAirportName: "",
            arrDate: "",
            arrTime: "",
            buttonText: "",
            buttonUrl: "",
            highlightText: "",
            highlightColor: ""
          }
          return { ...s, items: nextItems }
        }
        return s
      })
      updateState(nextSections)
      if (editingItemSectionId === secId && editingItemIndex === itemIdx) {
        // force refresh edit panel
        setEditingItemIndex(null)
        setTimeout(() => setEditingItemIndex(itemIdx), 50)
      }
    }
  }

  // Item Operations
  const handleSelectItemType = (itemType) => {
    const newItem = {
      id: "item-" + Math.random().toString(36).substring(2, 9),
      type: itemType,
      title: itemType === "bookingButton" ? "Booking Button" : itemType === "attachment" ? "Document Attachment" : itemType.charAt(0).toUpperCase() + itemType.slice(1),
      icon: getDefaultIconForType(itemType),
      transportMode: "",
      description: "",
      image: "",
      images: [],
      address: "",
      checkInDate: "",
      checkInTime: "",
      checkInHideDate: false,
      checkOutDate: "",
      checkOutTime: "",
      checkOutHideDate: false,
      roomType: "",
      phone: "",
      website: "",
      date: "",
      time: "",
      hideDate: false,
      duration: "",
      depAddress: "",
      depDate: "",
      depTime: "",
      depHideDate: false,
      arrAddress: "",
      arrDate: "",
      arrTime: "",
      arrHideDate: false,
      airline: "",
      flightNumber: "",
      depAirportCode: "",
      depAirportName: "",
      arrAirportCode: "",
      arrAirportName: "",
      buttonText: "Book Now",
      buttonUrl: "",
      buttonTextTheme: "Light",
      highlightText: "",
      highlightColor: itemType === "bookingButton" ? "#334155" : "#FFFBEB",
      linkTitle: "",
      linkUrl: "",
      videoUrl: "",
      attachmentName: "",
      attachmentUrl: "",
      attachmentSize: "",
      attachmentBytes: null
    }

    const nextSections = sections.map(sec => {
      if (sec.id === editingItemSectionId) {
        return { ...sec, items: [...(sec.items || []), newItem] }
      }
      return sec
    })
    updateState(nextSections)
    const targetSec = nextSections.find(s => s.id === editingItemSectionId)
    // Open the new item in the sidebar (a previously selected section must not keep it).
    setEditingSection(null)
    setEditingItemIndex((targetSec.items || []).length - 1)
    setIsAddItemModalOpen(false)
  }

  const handleAddAdditionalContent = (contentType) => {
    if (!editingItemSectionId) return
    const targetSec = sections.find(s => s.id === editingItemSectionId)
    if (!targetSec) return

    let defaultTitle = contentType.charAt(0).toUpperCase() + contentType.slice(1)
    if (contentType === "bookingButton") defaultTitle = "Booking Button"
    if (contentType === "text") defaultTitle = "Text Note"
    if (contentType === "highlight") defaultTitle = "Highlight Note"
    if (contentType === "video") defaultTitle = "Video"
    if (contentType === "attachment") defaultTitle = "Document Attachment"
    if (contentType === "link") defaultTitle = "Resource Link"
    if (contentType === "map") defaultTitle = "Location & Map"

    const newItem = {
      id: "item-" + Math.random().toString(36).substring(2, 9),
      type: contentType,
      title: defaultTitle,
      icon: getDefaultIconForType(contentType),
      description: "",
      image: "",
      images: [],
      address: "",
      date: "",
      time: "",
      duration: "",
      phone: "",
      website: "",
      buttonText: "Book Now",
      buttonUrl: "",
      buttonTextTheme: "Light",
      highlightText: "",
      highlightColor: contentType === "bookingButton" ? "#334155" : "#FFFBEB",
      linkTitle: "",
      linkUrl: "",
      videoUrl: "",
      attachmentName: "",
      attachmentUrl: ""
    }

    const nextSections = sections.map(sec => {
      if (sec.id === editingItemSectionId) {
        const items = [...(sec.items || [])]
        const insertPos = (editingItemIndex !== null && editingItemIndex >= 0) ? editingItemIndex + 1 : items.length
        items.splice(insertPos, 0, newItem)
        return { ...sec, items }
      }
      return sec
    })

    updateState(nextSections)
    const nextIdx = (editingItemIndex !== null && editingItemIndex >= 0) ? editingItemIndex + 1 : 0
    setEditingItemIndex(nextIdx)
  }

  const deleteItem = (secId, itemIdx) => {
    const nextSections = sections.map(sec => {
      if (sec.id === secId) {
        const nextItems = (sec.items || []).filter((_, idx) => idx !== itemIdx)
        return { ...sec, items: nextItems }
      }
      return sec
    })
    updateState(nextSections)
    if (editingItemSectionId === secId && editingItemIndex === itemIdx) {
      setEditingItemIndex(null)
      setEditingItemSectionId(null)
    }
  }

  const moveItem = (secId, itemIdx, dir) => {
    const nextSections = sections.map(sec => {
      if (sec.id === secId) {
        const nextItems = [...(sec.items || [])]
        const target = itemIdx + dir
        if (target < 0 || target >= nextItems.length) return sec
        const temp = nextItems[itemIdx]
        nextItems[itemIdx] = nextItems[target]
        nextItems[target] = temp
        return { ...sec, items: nextItems }
      }
      return sec
    })
    updateState(nextSections)
  }

  // Icons configurations
  const ROW1_TYPES = [
    { type: "accommodation", label: "Accommodation", icon: Bed },
    { type: "activity",      label: "Activity",      icon: Camera },
    { type: "meal",          label: "Meal",          icon: Utensils },
    { type: "transport",     label: "Transport",     icon: Car },
    { type: "flight",        label: "Flight",        icon: Plane },
    { type: "information",   label: "Information",   icon: Compass },
  ]

  const ROW2_TYPES = [
    { type: "text",          label: "Text",          icon: null },
    { type: "highlight",     label: "Highlight",     icon: Megaphone },
    { type: "image",         label: "Image",         icon: Image },
    { type: "bookingButton", label: "Booking Button", icon: MousePointer },
    { type: "attachment",    label: "Attachment",    icon: Paperclip },
    { type: "link",          label: "Link",          icon: LinkIcon },
  ]

  const getSelectableIconsForType = (itemType) => {
    switch (itemType) {
      case "accommodation":
        return [
          { name: "bed" },
          { name: "home" },
          { name: "building" },
          { name: "tent" }
        ]
      case "activity":
        return [
          { name: "camera" },
          { name: "binoculars" },
          { name: "ticket" },
          { name: "bicycle" },
          { name: "group" },
          { name: "ski" },
          { name: "attraction" }
        ]
      case "meal":
        return [
          { name: "utensils" },
          { name: "food" },
          { name: "riceBowl" },
          { name: "wine" },
          { name: "glass" },
          { name: "beer" },
          { name: "pizza" }
        ]
      case "transport":
        return [
          { name: "car" },
          { name: "bus" },
          { name: "train" },
          { name: "boat" },
          { name: "taxi" },
          { name: "motorcycle" }
        ]
      case "flight":
        return [
          { name: "airplane" },
          { name: "takeoff" },
          { name: "landing" },
          { name: "globe" }
        ]
      case "information":
        return [
          { name: "compass" },
          { name: "book" },
          { name: "location" },
          { name: "weather" },
          { name: "check" },
          { name: "x" },
          { name: "info" }
        ]
      case "highlight":
        return [
          { name: "megaphone" },
          { name: "lightbulb" },
          { name: "info" },
          { name: "check" },
          { name: "warning" }
        ]
      default:
        return []
    }
  }

  const getDefaultIconForType = (itemType) => {
    const list = getSelectableIconsForType(itemType)
    return list.length > 0 ? list[0].name : "info"
  }




  // **bold**, *italic*, ~~strike~~, <u>underline</u> and links; [label](url) links
  // are normalised (no relative admin routes) and open in a new tab (client 2.9).
  const renderFormattedText = (content) => renderSharedFormattedText(content)

  const renderDescriptionContent = (text, title = "") => {
    if (!text) return null
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean)
    const isBulleted = lines.some(l => l.startsWith("•") || l.startsWith("-") || l.startsWith("*") || /^\d+\./.test(l))
    const isList = isBulleted || String(title || "").toLowerCase().includes("inclusion") || String(title || "").toLowerCase().includes("exclusion")
    
    if (isList) {
      return (
        <ul style={{ margin: 0, paddingLeft: 20, color: "#4B5563", lineHeight: 1.7, fontFamily: "inherit" }}>
          {lines.map((line, i) => {
            const cleanLine = line.replace(/^([•\-\*]|\d+\.)\s*/, "")
            return <li key={i} style={{ marginBottom: 6 }}>{renderFormattedText(cleanLine)}</li>
          })}
        </ul>
      )
    }
    return (
      <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, color: "#4B5563" }}>
        {lines.map((line, idx) => (
          <div key={idx} style={{ marginBottom: idx < lines.length - 1 ? 6 : 0 }}>
            {renderFormattedText(line)}
          </div>
        ))}
      </div>
    )
  }

  const renderDynamicPreview = (item) => {
    switch (item.type) {
      case "accommodation":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {item.address && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}><MapPin size={14} style={INLINE_ICON} />{item.address}</div>}
            {item.roomType && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}><BedDouble size={14} style={INLINE_ICON} />Room type: {item.roomType}</div>}
            {/* Check-in / check-out are shown above the description (renderItemDateTimeMeta). */}
            {item.phone && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><Phone size={13} style={INLINE_ICON} />{item.phone}</div>}
            {item.website && <div style={{ fontSize: "0.85rem", color: "#2563EB" }}><LinkIcon size={13} style={INLINE_ICON} />{item.website}</div>}
          </div>
        )
      case "activity":
      case "meal":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {item.address && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}><MapPin size={14} style={INLINE_ICON} />{item.address}</div>}
            {item.phone && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><Phone size={13} style={INLINE_ICON} />{item.phone}</div>}
            {item.website && <div style={{ fontSize: "0.85rem", color: "#2563EB" }}><LinkIcon size={13} style={INLINE_ICON} />{item.website}</div>}
          </div>
        )
      case "transport": {
        const mode = getTransportMode(item)
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8, borderLeft: "2px solid #E5E7EB", paddingLeft: 12 }}>
            {mode ? (
              <span data-testid="transport-mode-pill" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px", borderRadius: 999, background: "#EEF2FF", color: "#3730A3", fontSize: "0.78rem", fontWeight: 700 }}>
                <ItineraryIcon name={mode.icon} size={14} /> {mode.label}
              </span>
            ) : (
              <span style={{ alignSelf: "flex-start", fontSize: "0.75rem", color: "#B45309" }}>Choose a transport mode in the sidebar</span>
            )}
            <div>
              <div style={{ fontSize: "0.82rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>Departure</div>
              {item.depAddress && <div style={{ fontSize: "0.88rem", color: "#374151" }}><MapPin size={14} style={INLINE_ICON} />{item.depAddress}</div>}
            </div>
            <div>
              <div style={{ fontSize: "0.82rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>Arrival</div>
              {item.arrAddress && <div style={{ fontSize: "0.88rem", color: "#374151" }}><MapPin size={14} style={INLINE_ICON} />{item.arrAddress}</div>}
            </div>
          </div>
        )
      }
      case "flight":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            {(item.airline || item.flightNumber) && (
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#111827" }}>
                <Plane size={14} style={INLINE_ICON} />{item.airline} {item.flightNumber}
              </div>
            )}
            <div style={twoColGridStyle}>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase" }}>Takeoff</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{item.depAirportCode}</div>
                {item.depAirportName && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.depAirportName}</div>}
                {!item.depHideDate && item.depDate && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{formatDateDisplay(item.depDate)} {item.depTime ? `${item.depTime}` : ""}</div>}
              </div>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase" }}>Landing</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{item.arrAirportCode}</div>
                {item.arrAirportName && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.arrAirportName}</div>}
                {!item.arrHideDate && item.arrDate && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{formatDateDisplay(item.arrDate)} {item.arrTime ? `${item.arrTime}` : ""}</div>}
              </div>
            </div>
          </div>
        )
      case "bookingButton": {
        const btnBg = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(item.highlightColor || "") ? item.highlightColor : "#334155"
        const btnTextColor = (item.buttonTextTheme || "Light").toLowerCase() === "dark" ? "#1E293B" : "#FFFFFF"
        const targetHref = normalizeUrl(item.buttonUrl) || (item.connectedTripId ? `/manage-trip/${item.connectedTripId}` : (connectedTripId ? `/manage-trip/${connectedTripId}` : "#"))
        return (
          <div style={{ marginTop: 12 }}>
            <a 
              href={targetHref} 
              target="_blank" 
              rel="noreferrer" 
              style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                height: 42, padding: "0 24px", 
                background: btnBg, 
                color: btnTextColor,
                borderRadius: 8, fontWeight: 600, fontSize: "0.9rem", textDecoration: "none",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                transition: "opacity 0.2s"
              }}
            >
              {item.buttonText || "Book Now"}
            </a>
          </div>
        )
      }
      case "highlight": {
        const color = item.highlightColor || "#FFFBEB";
        const colorMap = {
          "#F1F5F9": { border: "#CBD5E1", text: "#334155" },
          "#E0F2FE": { border: "#BAE6FD", text: "#0369A1" },
          "#DCFCE7": { border: "#BBF7D0", text: "#15803D" },
          "#FEF9C3": { border: "#FDE68A", text: "#78350F" },
          "#FFFBEB": { border: "#FDE68A", text: "#78350F" },
          "#FCE7F3": { border: "#FBCFE8", text: "#BE185D" },
          "#FFFFFF": { border: "#E2E8F0", text: "#334155" }
        };
        const theme = colorMap[color] || { border: "#E2E8F0", text: "#334155" };
        return (
          <div style={{ display: "flex", gap: 12, padding: "16px", background: color, border: `1.5px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontSize: "0.85rem", marginTop: 12 }}>
            <ItineraryIcon name={item.icon} fallback={Megaphone} size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ lineHeight: 1.5, fontFamily: "inherit", flex: 1 }}>{renderFormattedText(item.description || item.highlightText)}</div>
          </div>
        );
      }
      case "video":
        return (
          <div style={{ marginTop: 12 }}>
            {item.videoUrl ? (
              (item.videoUrl.includes("youtube.com") || item.videoUrl.includes("youtu.be")) ? (
                <div style={{ position: "relative", paddingBottom: "56.25%", height: 0, overflow: "hidden", borderRadius: 8 }}>
                  <iframe 
                    src={item.videoUrl.replace("watch?v=", "embed/").replace("youtu.be/", "www.youtube.com/embed/")} 
                    title={item.title || "Video"}
                    style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0, borderRadius: 8 }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div style={{ padding: 14, background: "#0F172A", borderRadius: 8, color: "#fff", display: "flex", alignItems: "center", gap: 12 }}>
                  <Play size={22} style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{item.title || "Video Media"}</div>
                    <a href={item.videoUrl} target="_blank" rel="noreferrer" style={{ color: "#38BDF8", fontSize: "0.8rem", wordBreak: "break-all" }}>{item.videoUrl}</a>
                  </div>
                </div>
              )
            ) : (
              <div style={{ padding: "16px", border: "1.5px dashed #CBD5E1", borderRadius: 8, textAlign: "center", color: "#64748B", fontSize: "0.85rem", background: "#FAFBFD" }}>
                <Play size={14} style={INLINE_ICON} />Add a video URL in the sidebar to display video player.
              </div>
            )}
          </div>
        )
      case "attachment":
        return (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "#F8FAFC", border: "1.5px solid #E2E8F0", borderRadius: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                <Paperclip size={20} style={{ flexShrink: 0, color: "#475569" }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "#1E293B", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                    {item.attachmentName || item.title || "Attached Document"}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: item.attachmentUrl ? "#64748B" : "#B45309" }}>
                    {!item.attachmentUrl
                      ? <><AlertTriangle size={12} style={INLINE_ICON} />No file yet: upload a document in the sidebar</>
                      : getAttachmentSizeLabel(item) ? `Document File • ${getAttachmentSizeLabel(item)}` : "Document File (PDF / Office)"}
                  </div>
                </div>
              </div>
              {item.attachmentUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleOpenOrDownloadAttachment(item.attachmentUrl, item.attachmentName || item.title || "document", true)
                  }}
                  style={{
                    padding: "6px 14px",
                    background: "#2563EB",
                    color: "#fff",
                    borderRadius: 6,
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    border: "none",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    whiteSpace: "nowrap"
                  }}
                >
                  <Download size={14} /> Download / View
                </button>
              )}
            </div>
          </div>
        )
      case "link": {
        const safeUrl = normalizeExternalUrl(item.linkUrl)
        return (
          <div style={{ marginTop: 12 }}>
            <button 
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                e.preventDefault()
                if (safeUrl) {
                  window.open(safeUrl, "_blank", "noopener,noreferrer")
                } else {
                  showToast("Please enter a valid destination URL in the sidebar.")
                }
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                background: "#EFF6FF",
                border: "1.5px solid #BFDBFE",
                borderRadius: 8,
                color: "#1D4ED8",
                fontWeight: 600,
                fontSize: "0.88rem",
                cursor: "pointer",
                transition: "all 0.15s"
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#DBEAFE"}
              onMouseLeave={e => e.currentTarget.style.background = "#EFF6FF"}
              title={safeUrl ? `Open ${safeUrl} in new tab` : "Configure link in sidebar"}
            >
              <LinkIcon size={14} />
              <span>{item.linkTitle || item.title || "External Resource Link"}</span>
              <ExternalLink size={14} />
            </button>
            {!safeUrl && (
              <div data-testid="link-missing-url" style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", color: "#B45309", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 6, padding: "6px 10px" }}>
                <AlertTriangle size={14} /> Add a destination URL: this button is hidden on the traveller page until it has a valid web address.
              </div>
            )}
          </div>
        )
      }
      case "map": {
        const mapQuery = item.address || item.title || "Location Point"
        const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`
        return (
          <div style={{ marginTop: 12, borderRadius: 10, overflow: "hidden", border: "1px solid #E2E8F0", background: "#F8FAFC", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" }}>
            <div style={{ padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", borderBottom: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <MapIcon size={20} style={{ flexShrink: 0, color: "#2563EB" }} />
                <div>
                  <div style={{ fontWeight: 600, color: "#1E293B", fontSize: "0.88rem" }}>
                    {item.address || "Interactive Location Map"}
                  </div>
                </div>
              </div>
              {item.address && (
                <a 
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.address)}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  style={{ padding: "6px 12px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 6, color: "#2563EB", fontSize: "0.8rem", fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
                  title="Open full Google Maps in new tab"
                >
                  Open Maps <ExternalLink size={12} />
                </a>
              )}
            </div>
            <div style={{ width: "100%", height: 260, position: "relative" }}>
              <iframe
                title={item.title || "Interactive Map"}
                src={embedUrl}
                style={{ width: "100%", height: "100%", border: 0 }}
                loading="lazy"
                allowFullScreen
              />
            </div>
          </div>
        )
      }
      case "image":
        return (
          <div style={{ marginTop: 12 }}>
            {(item.image || (item.images && item.images.length > 0)) ? (
              <div style={{ borderRadius: 8, overflow: "hidden", border: "1px solid #E2E8F0", position: "relative" }}>
                <img 
                  src={item.image || item.images[0]} 
                  alt={item.title || "Image"} 
                  style={{ width: "100%", maxHeight: 340, objectFit: "cover", display: "block" }} 
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.style.display = "none";
                    if (e.currentTarget.nextElementSibling && e.currentTarget.nextElementSibling.classList.contains("img-error-fallback")) {
                      e.currentTarget.nextElementSibling.style.display = "flex";
                    }
                  }}
                />
                <div 
                  className="img-error-fallback"
                  style={{ display: "none", width: "100%", minHeight: 180, background: "#F8FAFC", color: "#64748B", fontSize: "0.85rem", alignItems: "center", justifyContent: "center", flexDirection: "column", padding: "24px", textAlign: "center" }}
                >
                  <AlertTriangle size={26} style={{ marginBottom: 6, color: "#D97706" }} />
                  <span style={{ fontWeight: 600 }}>Image could not be loaded from remote server</span>
                  <span style={{ fontSize: "0.75rem", color: "#94A3B8", marginTop: 4 }}>The remote host might block hotlinking. Try uploading the image file directly.</span>
                </div>
              </div>
            ) : (
              <div style={{ padding: "28px 16px", border: "1.5px dashed #CBD5E1", borderRadius: 8, textAlign: "center", color: "#64748B", fontSize: "0.85rem", background: "#FAFBFD" }}>
                <Image size={14} style={INLINE_ICON} />No image attached yet. Upload or import an image from the sidebar.
              </div>
            )}
          </div>
        )
      default:
        return null
    }
  }

  // Outline View Renderer
  const renderOutlineView = () => (
    <div style={{ maxWidth: 840, margin: "32px auto", padding: "0 24px", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8, background: "#fff", padding: "20px 24px", borderRadius: 12, border: "1px solid #E5E7EB", boxShadow: "0 2px 4px rgba(0,0,0,0.03)" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>Itinerary Outline & Structure</h3>
          <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#6B7280", fontFamily: "inherit" }}>Reorder sections, review item breakdown, and customize itinerary flow.</p>
        </div>
        <button 
          onClick={() => {
            setInsertAfterIndex(sections.length - 1)
            setIsAddSectionModalOpen(true)
          }} 
          style={{ height: 38, padding: "0 18px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit" }}
        >
          <Plus size={16} /> Add Section
        </button>
      </div>

      {sections.map((sec, idx) => (
        <div key={sec.id} style={{ background: "#fff", border: editingSection?.id === sec.id ? "2px solid #2563EB" : "1px solid #E5E7EB", borderRadius: 12, padding: "18px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 2px 4px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <GripVertical size={18} style={{ color: "#9CA3AF", flexShrink: 0 }} />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontWeight: 700, fontSize: "0.98rem", color: "#111827", fontFamily: "inherit" }}>{sec.title}</span>
                <span style={{ fontSize: "0.72rem", padding: "2px 8px", borderRadius: 12, background: "#EFF6FF", color: "#2563EB", fontWeight: 700, textTransform: "uppercase" }}>{sec.type}</span>
              </div>
              <div style={{ fontSize: "0.82rem", color: "#6B7280", marginTop: 4, fontFamily: "inherit" }}>
                {sec.subtitle || "Standard Section"} · {sec.items?.length || 0} item(s)
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button onClick={() => moveSection(idx, -1)} disabled={!canMoveSection(idx, -1)} style={{ ...iconBtnStyle, opacity: canMoveSection(idx, -1) ? 1 : 0.4, cursor: canMoveSection(idx, -1) ? "pointer" : "not-allowed" }} title={isDaySection(sec) ? "Move day up" : "Move Up"} aria-label="Move up"><ArrowUp size={16} /></button>
            <button onClick={() => moveSection(idx, 1)} disabled={!canMoveSection(idx, 1)} style={{ ...iconBtnStyle, opacity: canMoveSection(idx, 1) ? 1 : 0.4, cursor: canMoveSection(idx, 1) ? "pointer" : "not-allowed" }} title={isDaySection(sec) ? "Move day down" : "Move Down"} aria-label="Move down"><ArrowDown size={16} /></button>
            <button onClick={() => { setInsertAfterIndex(idx); setIsAddSectionModalOpen(true) }} style={{ ...iconBtnStyle, color: "#2563EB" }} title="Insert Section Below"><Plus size={16} /></button>
            <button onClick={() => { setEditingSection(sec); setActiveTab("itinerary") }} style={{ ...iconBtnStyle, color: "#2563EB" }} title="Edit Section"><Pencil size={16} /></button>
            <button onClick={() => saveSectionToLibrary(sec)} style={iconBtnStyle} title="Save to Library"><Bookmark size={16} /></button>
            <button onClick={() => duplicateSection(sec)} style={iconBtnStyle} title="Duplicate"><Copy size={16} /></button>
            <button onClick={() => deleteSection(sec.id)} style={{ ...iconBtnStyle, color: "#EF4444" }} title="Delete"><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </div>
  )

  // Remove a route point by id from the LATEST sections (the marker pop-up calls
  // this after other edits may have happened: no stale closure, client 2.11).
  const deleteMapPoint = (secId, index, locId) => {
    let removed = false
    const next = applyUpdate(latest => latest.map(s => {
      if (s.id !== secId) return s
      const locs = s.locations || []
      const nextLocs = locId ? locs.filter(l => l.id !== locId) : locs.filter((_, i) => i !== index)
      if (nextLocs.length === locs.length) return s
      removed = true
      return { ...s, locations: nextLocs }
    }))
    if (!removed) return
    const nextLocs = (next.find(s => s.id === secId) || {}).locations || []
    setEditingSection(prev => (prev && prev.id === secId ? { ...prev, locations: nextLocs } : prev))
    setActiveMapLocations(prev => ({ ...prev, [secId]: null }))
    saveNow(next, titleRef.current)
    showToast("Location point removed")
  }

  // Section Renderers
  const renderSectionVisual = (sec, idx) => {
    // 50/50 split layout
    const leftBg = "#F0FDFA"
    const isSelected = editingSection?.id === sec.id
    
    return (
      <div 
        key={sec.id} 
        id={sec.id}
        onClick={() => {
          setEditingSection(sec)
          setEditingItemIndex(null)
          setEditingItemSectionId(null)
        }}
        style={{
          display: "flex",
          flexDirection: viewMode === "mobile" ? "column" : "row",
          background: "#fff",
          borderBottom: "1px solid #E5E7EB",
          minHeight: 380,
          position: "relative",
          cursor: "pointer",
          border: isSelected ? "2.5px solid #00A6C4" : "1px solid #E5E7EB",
          borderTopLeftRadius: idx === 0 ? 12 : 0,
          borderTopRightRadius: idx === 0 ? 12 : 0,
          boxShadow: isSelected ? "0 0 0 3px rgba(0, 166, 196, 0.18), 0 8px 24px -4px rgba(0,0,0,0.08)" : "none",
          zIndex: isSelected ? 20 : 1,
          transition: "border-color 0.15s, box-shadow 0.15s"
        }}
        className="itinerary-section"
      >
        {/* Floating vertical control toolbar (Move Up, Move Down, Duplicate, Clear, Delete) - Positioned safely inside section */}
        {isSelected && (
          <div 
            className="floating-actions-toolbar"
            style={{
              position: "absolute",
              right: 14,
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 100,
              display: "flex",
              flexDirection: "column",
              background: "#fff",
              border: "1.5px solid #CBD5E1",
              borderRadius: 10,
              padding: "6px 4px",
              gap: 8,
              alignItems: "center",
              boxShadow: "0 10px 25px -3px rgba(0,0,0,0.18), 0 4px 8px -2px rgba(0,0,0,0.08)",
              width: 36,
              boxSizing: "border-box"
            }} 
            onClick={e => e.stopPropagation()}
          >
            <button 
              onClick={() => moveSection(idx, -1)} 
              disabled={!canMoveSection(idx, -1)} 
              aria-label="Move up"
              style={{
                background: "transparent",
                border: "none",
                color: !canMoveSection(idx, -1) ? "#CBD5E1" : "#475569",
                cursor: !canMoveSection(idx, -1) ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 5,
                borderRadius: 6,
                transition: "all 0.15s",
                outline: "none"
              }}
              onMouseEnter={e => { if (canMoveSection(idx, -1)) e.currentTarget.style.background = "#F1F5F9" }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent" }}
              title={isDaySection(sec) ? (canMoveSection(idx, -1) ? "Move day up" : "First day") : "Move Section Up"}
            >
              <ArrowUp size={16} strokeWidth={2.5} />
            </button>
            <button 
              onClick={() => moveSection(idx, 1)} 
              disabled={!canMoveSection(idx, 1)} 
              aria-label="Move down"
              style={{
                background: "transparent",
                border: "none",
                color: !canMoveSection(idx, 1) ? "#CBD5E1" : "#475569",
                cursor: !canMoveSection(idx, 1) ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 5,
                borderRadius: 6,
                transition: "all 0.15s",
                outline: "none"
              }}
              onMouseEnter={e => { if (canMoveSection(idx, 1)) e.currentTarget.style.background = "#F1F5F9" }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent" }}
              title={isDaySection(sec) ? (canMoveSection(idx, 1) ? "Move day down" : "Last day") : "Move Section Down"}
            >
              <ArrowDown size={16} strokeWidth={2.5} />
            </button>
            <button 
              onClick={() => saveSectionToLibrary(sec)} 
              style={{
                background: "transparent",
                border: "none",
                color: "#475569",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 5,
                borderRadius: 6,
                transition: "all 0.15s",
                outline: "none"
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#EFF6FF"; e.currentTarget.style.color = "#2563EB" }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#475569" }}
              title="Save Section to Library"
            >
              <Bookmark size={16} strokeWidth={2.2} />
            </button>
            <button 
              onClick={() => duplicateSection(sec)} 
              style={{
                background: "transparent",
                border: "none",
                color: "#475569",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 5,
                borderRadius: 6,
                transition: "all 0.15s",
                outline: "none"
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#EFF6FF"; e.currentTarget.style.color = "#2563EB" }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#475569" }}
              title="Duplicate Section"
            >
              <Copy size={16} strokeWidth={2.2} />
            </button>
            <button 
              onClick={() => clearSection(sec.id)} 
              style={{
                background: "transparent",
                border: "none",
                color: "#475569",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 5,
                borderRadius: 6,
                transition: "all 0.15s",
                outline: "none"
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#FFFBEB"; e.currentTarget.style.color = "#D97706" }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#475569" }}
              title="Clear Section Content"
            >
              <Eraser size={16} strokeWidth={2} />
            </button>
            <button 
              onClick={() => deleteSection(sec.id)} 
              style={{
                background: "transparent",
                border: "none",
                color: "#EF4444",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 5,
                borderRadius: 6,
                transition: "all 0.15s",
                outline: "none"
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#FEF2F2"; e.currentTarget.style.color = "#DC2626" }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#EF4444" }}
              title="Delete Section"
            >
              <Trash2 size={16} strokeWidth={2.2} />
            </button>
          </div>
        )}

        {/* Left Side */}
        <div style={{
          width: viewMode === "mobile" ? "100%" : "38%",
          background: leftBg,
          padding: viewMode === "mobile" ? "24px 20px" : "44px 38px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          borderRight: viewMode === "mobile" ? "none" : "1px solid #E5E7EB",
          borderBottom: viewMode === "mobile" ? "1px solid #E5E7EB" : "none",
          borderTopLeftRadius: idx === 0 ? 10 : 0,
          boxSizing: "border-box"
        }}>
          <div style={{ fontSize: "0.82rem", color: "#EA580C", fontWeight: 700, letterSpacing: "0.08em", marginBottom: 8, textTransform: "uppercase" }}>{sec.subtitle || ""}</div>
          <h2 style={{ fontSize: viewMode === "mobile" ? "1.5rem" : "1.85rem", fontWeight: 600, color: "#0F172A", margin: 0, textTransform: "uppercase", letterSpacing: "0.03em", lineHeight: 1.25 }}>{sec.title}</h2>
        </div>

        {/* Right Side */}
        <div style={{
          width: viewMode === "mobile" ? "100%" : "62%",
          padding: viewMode === "mobile" ? "24px 20px" : "44px 44px",
          paddingRight: isSelected ? (viewMode === "mobile" ? 56 : 64) : (viewMode === "mobile" ? 20 : 44),
          borderTopRightRadius: idx === 0 && viewMode !== "mobile" ? 10 : 0,
          display: "flex",
          flexDirection: "column",
          gap: 22,
          boxSizing: "border-box"
        }}>
          {sec.headline && <p style={{ fontSize: "1.05rem", color: "#334155", margin: 0, lineHeight: 1.65, fontWeight: 400 }}>{sec.headline}</p>}
          {sec.image && sec.type !== "whatsIncluded" && sec.type !== "map" && (
            <img src={sec.image} style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 10, boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }} />
          )}

          {/* Type Specific Preview Renderers */}
          {sec.type === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14, background: "#F8FAFC", border: "1px solid #E2E8F0", padding: "20px 24px", borderRadius: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.78rem", color: "#64748B", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
                <Compass size={14} />
                <span>Auto-Generated Navigation Overview</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: viewMode === "mobile" ? "1fr" : "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
                {sections.filter(s => s.type !== "title" && s.type !== "overview").map((s, i) => (
                  <div 
                    key={s.id} 
                    onClick={(e) => {
                      e.stopPropagation()
                      document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" })
                    }}
                    style={{
                      display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                      background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8,
                      fontSize: "0.85rem", fontWeight: 600, color: "#1E293B", cursor: "pointer",
                      transition: "all 0.15s", boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.color = "#2563EB" }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.color = "#1E293B" }}
                  >
                    <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#EFF6FF", color: "#2563EB", fontSize: "0.72rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {i + 1}
                    </span>
                    <span style={{ textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{s.title}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sec.type === "pricing" && (
            <div style={{ display: "flex", gap: 12, padding: "16px 20px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, color: "#1E40AF", fontSize: "0.88rem" }}>
              <Zap size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>This section is auto-generated, based on the connected trip. Connect your trip.</div>
            </div>
          )}

          {sec.type === "aboutUs" && (
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 12 }}>
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.1rem", fontWeight: 700 }}>
                {currentUser?.full_name?.[0]?.toUpperCase() || "A"}
              </div>
              <div>
                <div style={{ fontWeight: 600, color: "#111827" }}>{currentUser?.full_name || "Akarsh B"}</div>
                <div style={{ fontSize: "0.82rem", color: "#6B7280" }}>{currentUser?.email || "owner@example.com"}</div>
              </div>
            </div>
          )}

          {sec.type === "whatsIncluded" && (
            <div style={{ display: "grid", gridTemplateColumns: viewMode === "mobile" ? "1fr" : "1fr 1fr", gap: 24 }}>
              <div>
                <h4 style={{ margin: "0 0 12px", color: "#111827", fontWeight: 600, fontSize: "0.95rem" }}>What's Included</h4>
                <ul style={{ paddingLeft: 20, margin: 0, color: "#4B5563", lineHeight: 1.6 }}>
                  {(sec.inclusions || []).map(inc => <li key={inc.id} style={{ marginBottom: 6 }}>{inc.text}</li>)}
                </ul>
              </div>
              <div>
                <h4 style={{ margin: "0 0 12px", color: "#111827", fontWeight: 600, fontSize: "0.95rem" }}>What's Excluded</h4>
                <ul style={{ paddingLeft: 20, margin: 0, color: "#4B5563", lineHeight: 1.6 }}>
                  {(sec.exclusions || []).map(exc => <li key={exc.id} style={{ marginBottom: 6 }}>{exc.text}</li>)}
                </ul>
              </div>
            </div>
          )}

          {sec.type === "map" && (
            <RouteMapVisualizer
              locations={sec.locations || []}
              activeLocationIndex={activeMapLocations[sec.id] ?? null}
              onSelectLocation={(index) => {
                setActiveMapLocations(prev => ({ ...prev, [sec.id]: index }))
                if (editingSection?.id === sec.id && sec.locations && sec.locations[index]) {
                  const targetInput = document.getElementById(`loc-input-${sec.locations[index].id}`)
                  if (targetInput) {
                    targetInput.focus()
                    targetInput.scrollIntoView({ behavior: "smooth", block: "nearest" })
                  }
                }
              }}
              onDeleteLocation={(index, locId) => deleteMapPoint(sec.id, index, locId)}
              viewMode={viewMode}
              height={380}
              zoom={sec.mapZoom || 12}
            />
          )}

          {/* Content section items */}
          {sec.type !== "overview" && sec.type !== "map" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {(sec.items || []).map((item, itemIdx) => {
                const isItemActive = editingItemSectionId === sec.id && editingItemIndex === itemIdx;
                return (
                  <div 
                    key={item.id || itemIdx}
                    onClick={(e) => { e.stopPropagation(); setEditingItemSectionId(sec.id); setEditingItemIndex(itemIdx); setEditingSection(null) }}
                    style={{ 
                      padding: 16, 
                      paddingRight: isItemActive ? 52 : 16,
                      border: isItemActive ? "2.5px solid #00A6C4" : "1.5px solid #E5E7EB", 
                      borderRadius: 8, 
                      cursor: "pointer", 
                      transition: "all 0.2s",
                      position: "relative"
                    }}
                    onMouseEnter={e => { if (!isItemActive) e.currentTarget.style.borderColor = "#2563EB" }}
                    onMouseLeave={e => { if (!isItemActive) e.currentTarget.style.borderColor = "#E5E7EB" }}
                  >
                    {/* Floating vertical control toolbar for item (Move Up, Move Down, Duplicate, Clear, Delete) */}
                    {isItemActive && (
                      <div 
                        className="floating-actions-toolbar"
                        style={{
                          position: "absolute",
                          right: 12,
                          top: "50%",
                          transform: "translateY(-50%)",
                          zIndex: 100,
                          display: "flex",
                          flexDirection: "column",
                          background: "#fff",
                          border: "1.5px solid #CBD5E1",
                          borderRadius: 8,
                          padding: "6px 4px",
                          gap: 8,
                          alignItems: "center",
                          boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
                          width: 32,
                          boxSizing: "border-box"
                        }} 
                        onClick={e => e.stopPropagation()}
                      >
                        <button 
                          onClick={() => moveItem(sec.id, itemIdx, -1)} 
                          disabled={itemIdx === 0} 
                          style={{
                            background: "transparent",
                            border: "none",
                            color: itemIdx === 0 ? "#CBD5E1" : "#475569",
                            cursor: itemIdx === 0 ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 4,
                            borderRadius: 4,
                            transition: "all 0.15s",
                            outline: "none"
                          }}
                          title="Move Up"
                        >
                          <ArrowUp size={16} strokeWidth={2.5} />
                        </button>
                        <button 
                          onClick={() => moveItem(sec.id, itemIdx, 1)} 
                          disabled={itemIdx === (sec.items || []).length - 1} 
                          style={{
                            background: "transparent",
                            border: "none",
                            color: itemIdx === (sec.items || []).length - 1 ? "#CBD5E1" : "#475569",
                            cursor: itemIdx === (sec.items || []).length - 1 ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 4,
                            borderRadius: 4,
                            transition: "all 0.15s",
                            outline: "none"
                          }}
                          title="Move Down"
                        >
                          <ArrowDown size={16} strokeWidth={2.5} />
                        </button>
                        <button 
                          onClick={() => duplicateItem(sec.id, itemIdx)} 
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#475569",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 4,
                            borderRadius: 4,
                            transition: "all 0.15s",
                            outline: "none"
                          }}
                          title="Duplicate"
                        >
                          <Copy size={16} strokeWidth={2.2} />
                        </button>
                        <button 
                          onClick={() => clearItem(sec.id, itemIdx)} 
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#475569",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 4,
                            borderRadius: 4,
                            transition: "all 0.15s",
                            outline: "none"
                          }}
                          title="Clear content"
                        >
                          <Eraser size={16} strokeWidth={2} />
                        </button>
                        <button 
                          onClick={() => deleteItem(sec.id, itemIdx)} 
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#EF4444",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 4,
                            borderRadius: 4,
                            transition: "all 0.15s",
                            outline: "none"
                          }}
                          title="Delete"
                        >
                          <Trash2 size={16} strokeWidth={2.2} />
                        </button>
                      </div>
                    )}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, color: "#111827", marginBottom: 8 }}>
                      <ItineraryIcon name={item.icon} size={16} style={{ flexShrink: 0, color: "#475569" }} />
                      <span>{item.title}</span>
                    </div>
                    {renderItemDateTimeMeta(item)}
                    {item.type !== "highlight" && renderDescriptionContent(item.description, item.title)}
                    {item.type !== "image" && (item.image || (item.images && item.images.length > 0)) && (
                      <div style={{ marginTop: 10, borderRadius: 8, overflow: "hidden", border: "1px solid #E2E8F0", position: "relative" }}>
                        <img 
                          src={item.image || item.images[0]} 
                          alt={item.title || "Photo"} 
                          style={{ width: "100%", maxHeight: 280, objectFit: "cover", display: "block" }} 
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.style.display = "none";
                            if (e.currentTarget.nextElementSibling && e.currentTarget.nextElementSibling.classList.contains("img-error-fallback")) {
                              e.currentTarget.nextElementSibling.style.display = "flex";
                            }
                          }}
                        />
                        <div 
                          className="img-error-fallback"
                          style={{ display: "none", width: "100%", minHeight: 140, background: "#F8FAFC", color: "#64748B", fontSize: "0.82rem", alignItems: "center", justifyContent: "center", flexDirection: "column", padding: "16px", textAlign: "center" }}
                        >
                          <AlertTriangle size={22} style={{ marginBottom: 4, color: "#D97706" }} />
                          <span style={{ fontWeight: 600 }}>Image could not be loaded from remote server</span>
                        </div>
                      </div>
                    )}
                    {renderDynamicPreview(item)}
                  </div>
                )
              })}
              <button 
                onClick={(e) => { e.stopPropagation(); setEditingItemSectionId(sec.id); setIsAddItemModalOpen(true) }}
                style={{ height: 38, border: "1.5px dashed #2563EB", background: "#fff", color: "#2563EB", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 8 }}
              >
                <Plus size={16} /> Add Item
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Section Editors
  const renderSectionEditorContent = () => {
    if (!editingSection) return null

    const currentSection = sections.find(s => s.id === editingSection.id) || editingSection

    const updateSection = (updates, shouldSaveNow = false) => {
      setEditingSection(prev => prev ? { ...prev, ...updates } : null)
      const secId = currentSection.id
      let nextTitle = titleRef.current
      if ((currentSection.type === "title" || currentSection.id === "sec-title") && updates.title !== undefined) {
        nextTitle = updates.title
      }
      // Always applied to the latest sections (never a stale copy).
      const nextSections = applyUpdate(latest => latest.map(s => (s.id === secId ? { ...s, ...updates } : s)), nextTitle)
      if (shouldSaveNow) {
        saveNow(nextSections, nextTitle)
      }
    }

    const isWhatsIncluded = currentSection.type === "whatsIncluded"
    const isMap = currentSection.type === "map"
    const pointNumbers = isMap ? numberLocations(currentSection.locations || []) : []

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #F3F4F6", paddingBottom: 14, marginBottom: 4 }}>
          <button
            type="button"
            onClick={async () => {
              await saveNow()
              setEditingSection(null)
            }}
            style={{ background: "transparent", border: "none", cursor: "pointer", color: "#6B7280" }}
            title="Save and back"
          >
            <CornerDownLeft size={18} />
          </button>
          <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827", flex: 1 }}>Edit section</h3>
          <button
            type="button"
            onClick={async () => {
              const ok = await saveNow()
              showToast(ok ? "Section saved!" : "Could not save: check your connection and try again.")
            }}
            style={{ padding: "4px 12px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 6, color: "#2563EB", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
          >
            Save
          </button>
        </div>

        {currentSection.type === "overview" && (
          <div style={{ padding: "12px 16px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, color: "#B45309", fontSize: "0.82rem", lineHeight: 1.5 }}>
            <Zap size={13} style={INLINE_ICON} />The overview list is auto-generated and includes an overview of sections you add to your itinerary. No need to edit manually!
          </div>
        )}

        {currentSection.type === "pricing" && (
          <div style={{ padding: "12px 16px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, color: "#B45309", fontSize: "0.82rem", lineHeight: 1.5 }}>
            <Zap size={13} style={INLINE_ICON} />This section is auto-generated, based on the connected trip. Connect your trip.
          </div>
        )}

        {isDaySection(currentSection) && (
          <div style={{ padding: "8px 12px", background: "#F0F9FF", border: "1px solid #BAE6FD", borderRadius: 8, color: "#0369A1", fontSize: "0.76rem", lineHeight: 1.45 }}>
            Day section: ↑/↓ move it among the days only, and the "DAY n" at the start of the title is renumbered automatically.
          </div>
        )}

        <div>
          <label style={fieldLabelStyle}>Title</label>
          <input
            value={currentSection.title || ""}
            onChange={e => updateSection({ title: e.target.value })}
            style={sidebarInputStyle}
            disabled={currentSection.type === "overview" || currentSection.type === "pricing"}
            aria-label="Section title"
          />
        </div>

        <div>
          <label style={fieldLabelStyle}>Subtitle</label>
          <input
            value={stripPlaceholderText(currentSection.subtitle) || ""}
            onChange={e => updateSection({ subtitle: e.target.value })}
            style={sidebarInputStyle}
            placeholder="Optional subtitle"
            aria-label="Section subtitle"
          />
        </div>

        <div>
          <label style={fieldLabelStyle}>Headline</label>
          <textarea
            value={stripPlaceholderText(currentSection.headline) || ""}
            onChange={e => updateSection({ headline: e.target.value })}
            onBlur={e => {
              const fixed = normalizeInlineLinks(e.target.value)
              if (fixed !== e.target.value) updateSection({ headline: fixed })
            }}
            style={{ ...sidebarInputStyle, height: 80, resize: "vertical", padding: 10 }}
            placeholder="Optional headline text"
            aria-label="Section headline"
          />
        </div>

        {!isWhatsIncluded && !isMap && (
          <div>
            <label style={fieldLabelStyle}>Main Image</label>
            {currentSection.image && (
              <img src={currentSection.image} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 8, border: "1px solid #E2E8F0", marginBottom: 8 }} onError={e => { e.currentTarget.style.display = "none" }} />
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => setMediaPicker({ target: "section", secId: currentSection.id, multiple: false })}
                style={{ flex: 1, height: 42, border: "1.5px solid #2563EB", borderRadius: 8, background: "#EFF6FF", color: "#1D4ED8", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              >
                <Image size={15} /> Choose image
              </button>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                style={{ display: "none" }}
                id="section-image-upload"
              />
              <label
                htmlFor="section-image-upload"
                style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  height: 42, padding: "0 16px", border: "1.5px solid #E5E7EB", borderRadius: 8,
                  background: "#F9FAFB", color: "#374151", fontWeight: 600, fontSize: "0.85rem",
                  cursor: "pointer", whiteSpace: "nowrap", gap: 6
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#E5E7EB"}
                onMouseLeave={e => e.currentTarget.style.background = "#F9FAFB"}
              >
                <Upload size={15} /> Upload
              </label>
            </div>
            <input
              value={currentSection.image || ""}
              onChange={e => updateSection({ image: e.target.value })}
              style={{ ...sidebarInputStyle, marginTop: 8, fontSize: "0.78rem", height: 36 }}
              placeholder="or paste an image URL"
              aria-label="Main image URL"
            />
            <div style={{ fontSize: "0.72rem", color: "#64748B", marginTop: 4 }}>
              {uploadingImage ? "Uploading image…" : `Upload, pick from the media library or website images · max ${uploadLimits.max_image_mb} MB`}
            </div>
          </div>
        )}

        {isWhatsIncluded && (
          <InclusionsDnd
            inclusions={currentSection.inclusions || []}
            exclusions={currentSection.exclusions || []}
            onChange={({ inclusions, exclusions }) => updateSection({ inclusions, exclusions })}
            inputStyle={sidebarInputStyle}
            labelStyle={fieldLabelStyle}
          />
        )}

        {isMap && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={fieldLabelStyle}>Map Zoom Level</label>
              <select
                value={currentSection.mapZoom || 12}
                onChange={e => updateSection({ mapZoom: parseInt(e.target.value) || 12 })}
                style={sidebarInputStyle}
              >
                <option value={4}>4 - Continent</option>
                <option value={6}>6 - Country</option>
                <option value={10}>10 - Country / Region Level</option>
                <option value={12}>12 - Metro Area Level</option>
                <option value={13}>13 - Standard City View (Recommended)</option>
                <option value={15}>15 - District / Neighborhood Level</option>
                <option value={17}>17 - Street & Building Detail</option>
              </select>
              <span style={{ fontSize: "0.72rem", color: "#64748B", marginTop: 4, display: "block" }}>
                Zoom used for a single point, and the closest zoom when the map fits several points.
              </span>
            </div>

            <div>
              <label style={fieldLabelStyle}>Destinations & Route Points</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {(currentSection.locations || []).map((loc, i) => (
                  <div key={loc.id || `loc-row-${i}`} data-testid="map-point-row" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#64748B", width: 20, textAlign: "center", paddingTop: 12 }}>{pointNumbers[i] ? `${pointNumbers[i]}.` : "·"}</span>
                    <LocationPointInput
                      loc={loc}
                      inputId={`loc-input-${loc.id || i}`}
                      inputStyle={sidebarInputStyle}
                      onTextChange={(val) => {
                        // New text: the stored coordinates belonged to the old text.
                        const nextLocs = (currentSection.locations || []).map((l, idx) => {
                          if (idx !== i) return l
                          // eslint-disable-next-line no-unused-vars
                          const { lat, lng, lon, displayName, country, countryCode, ...rest } = l
                          return { ...rest, text: val }
                        })
                        updateSection({ locations: nextLocs })
                      }}
                      onPick={(fields) => {
                        const nextLocs = (currentSection.locations || []).map((l, idx) => (idx === i ? { ...l, ...fields } : l))
                        updateSection({ locations: nextLocs }, true)
                        setActiveMapLocations(prev => ({ ...prev, [currentSection.id]: i }))
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => deleteMapPoint(currentSection.id, i, loc.id)}
                      style={{ ...iconBtnStyle, color: "#EF4444", marginTop: 5 }}
                      title="Remove Location"
                      aria-label="Remove location"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const newLocId = "loc-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7)
                    const newItem = { id: newLocId, text: "" }
                    const nextLocs = [...(currentSection.locations || []), newItem]
                    updateSection({ locations: nextLocs }, true)
                    setActiveMapLocations(prev => ({ ...prev, [currentSection.id]: nextLocs.length - 1 }))
                    setTimeout(() => {
                      const inputEl = document.getElementById(`loc-input-${newLocId}`)
                      if (inputEl) {
                        inputEl.focus()
                        inputEl.scrollIntoView({ behavior: "smooth", block: "nearest" })
                      }
                    }, 60)
                  }}
                  style={{ width: "100%", height: 38, border: "1px dashed #2563EB", borderRadius: 8, background: "#EFF6FF", color: "#2563EB", cursor: "pointer", fontWeight: 600, fontSize: "0.82rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <Plus size={15} />
                  <span>+ Add destination point</span>
                </button>
                <span style={{ fontSize: "0.72rem", color: "#64748B" }}>
                  Type a place and pick it from the suggestions (OpenStreetMap) so the pin lands on the right one, e.g. "London, Canada" or "Paris, Texas".
                </span>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={async () => {
            const ok = await saveNow()
            showToast(ok ? "Section changes saved" : "Could not save: your changes are kept in this browser, try Save again")
            setEditingSection(null)
          }}
          style={{ width: "100%", marginTop: 12, height: 40, background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
        >
          Done
        </button>
      </div>
    )
  }

  const renderItemEditorContent = () => {
    const targetSec = sections.find(s => s.id === editingItemSectionId)
    if (!targetSec) return null
    const item = (targetSec.items || [])[editingItemIndex]
    if (!item) return null

    const secIdForItem = editingItemSectionId
    const itemIdForItem = item.id
    const itemIndexForItem = editingItemIndex
    // Always merged into the LATEST copy of the item (safe after an upload/await).
    const updateItem = (updates) => updateItemById(secIdForItem, itemIdForItem, updates, itemIndexForItem)

    const applyFormat = (formatType) => {
      const textarea = descriptionTextareaRef.current
      if (!textarea) return
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const currentVal = textarea.value || ""
      const selected = currentVal.substring(start, end)
      let replacement = ""
      let newCursorPos = start

      switch (formatType) {
        case "bold":
          replacement = selected ? `**${selected}**` : "**bold text**"
          newCursorPos = selected ? end + 4 : start + 13
          break
        case "italic":
          replacement = selected ? `*${selected}*` : "*italic text*"
          newCursorPos = selected ? end + 2 : start + 13
          break
        case "underline":
          replacement = selected ? `<u>${selected}</u>` : "<u>underlined text</u>"
          newCursorPos = selected ? end + 7 : start + 21
          break
        case "strike":
          replacement = selected ? `~~${selected}~~` : "~~strikethrough~~"
          newCursorPos = selected ? end + 4 : start + 17
          break
        case "bullet":
          if (selected) {
            replacement = selected.split("\n").map(l => `• ${l.replace(/^[•\-\*]\s*/, "")}`).join("\n")
          } else {
            replacement = "\n• "
          }
          newCursorPos = start + replacement.length
          break
        case "number":
          if (selected) {
            replacement = selected.split("\n").map((l, i) => `${i + 1}. ${l.replace(/^(\d+\.|\•|\-|\*)\s*/, "")}`).join("\n")
          } else {
            replacement = "\n1. "
          }
          newCursorPos = start + replacement.length
          break
        case "link": {
          const rawLink = window.prompt("Enter the web address (e.g. https://www.louvre.fr):", "https://")
          if (!rawLink) return
          // Only real web addresses: no relative admin routes (client 2.9).
          const linkUrl = normalizeUrl(rawLink)
          if (!linkUrl) {
            alert("That is not a valid web address. Use a full address such as https://www.louvre.fr")
            return
          }
          replacement = selected ? `[${selected}](${linkUrl})` : `[Resource Link](${linkUrl})`
          newCursorPos = start + replacement.length
          break
        }
        case "emoji":
          setShowEmojiPicker(prev => !prev)
          return
        default:
          return
      }

      const nextVal = currentVal.substring(0, start) + replacement + currentVal.substring(end)
      updateItem({ description: nextVal, highlightText: nextVal })
      setTimeout(() => {
        textarea.focus()
        textarea.setSelectionRange(newCursorPos, newCursorPos)
      }, 50)
    }

    const applyEmoji = (em) => {
      const textarea = descriptionTextareaRef.current
      if (!textarea) return
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const currentVal = textarea.value || ""
      const nextVal = currentVal.substring(0, start) + em + currentVal.substring(end)
      updateItem({ description: nextVal, highlightText: nextVal })
      setTimeout(() => {
        textarea.focus()
        const newPos = start + em.length
        textarea.setSelectionRange(newPos, newPos)
      }, 50)
    }

    const handleAiEnhance = () => {
      setIsAiGenerating(true)
      setTimeout(() => {
        let enhanced = ""
        const title = item.title || "Travel highlight"
        const currentDesc = item.description || item.highlightText || ""

        if (currentDesc.trim()) {
          enhanced = `${currentDesc.trim()}\n\nExpertly curated highlighting notable design features, historical context, and local architectural perspectives.`
        } else {
          switch (item.type) {
            case "accommodation":
              enhanced = `Boutique luxury lodging combining distinctive architectural aesthetics with refined amenities and prime urban access.`
              break
            case "activity":
              enhanced = `An insightful architectural exploration of ${title}, analyzing spatial form, contextual heritage, and contemporary structural design.`
              break
            case "meal":
              enhanced = `Curated culinary destination renowned for thoughtful regional gastronomy paired with striking interior design.`
              break
            case "transport":
              enhanced = `Comfortable private transit ensuring scenic views and seamless, punctual travel across itinerary stops.`
              break
            case "flight":
              enhanced = `Scheduled flight service coordinating direct, reliable arrival for upcoming itinerary schedule engagements.`
              break
            case "highlight":
              enhanced = `Important Notice: Please confirm your booking voucher and identification for scheduled access.`
              break
            default:
              enhanced = `A signature itinerary feature celebrating iconic design, local culture, and bespoke experiential travel.`
          }
        }

        updateItem({ description: enhanced, highlightText: enhanced })
        setIsAiGenerating(false)
      }, 600)
    }

    const isStockPlaceholder = (src) => {
      if (!src || typeof src !== "string") return true
      const s = src.toLowerCase()
      return s.includes("architecture_trip.jpg") || s.includes("image.png")
    }

    // Add image URLs (uploaded, media library, website images, imported) in
    // front of the item's images, on the LATEST item (client 2.3 / 2.7).
    const addItemImages = (urls, extra = {}) => {
      const clean = (urls || []).filter(Boolean)
      if (clean.length === 0) return
      updateItem(it => {
        const currentImages = Array.isArray(it.images) && it.images.length ? it.images : (it.image ? [it.image] : [])
        const cleanExisting = currentImages.filter(img => !isStockPlaceholder(img) && !clean.includes(img))
        const extraFields = typeof extra === "function" ? extra(it) : extra
        return { ...extraFields, image: clean[0], images: [...clean, ...cleanExisting] }
      })
    }

    const handleItemImageUpload = async (e) => {
      const input = e.target
      const files = Array.from(input.files || [])
      if (files.length === 0) return
      setItemImageUploading(true)
      const uploadedUrls = []
      const problems = []
      try {
        for (const file of files) {
          try {
            const res = await uploadImageFile(file)
            uploadedUrls.push(res.url)
          } catch (err) {
            problems.push(err.message || `"${file.name}" could not be uploaded.`)
          }
        }
        if (uploadedUrls.length > 0) {
          addItemImages(uploadedUrls)
          showToast(uploadedUrls.length === 1 ? "Image uploaded" : `${uploadedUrls.length} images uploaded`)
        }
        if (problems.length > 0) alert(problems.join("\n"))
      } finally {
        setItemImageUploading(false)
        if (input) input.value = ""
      }
    }

    const handleRemoveItemImage = (removeIdx) => {
      updateItem(it => {
        const currentImages = (it.images && it.images.length > 0) ? [...it.images] : (it.image ? [it.image] : [])
        const nextImages = currentImages.filter((_, i) => i !== removeIdx)
        return { image: nextImages[0] || "", images: nextImages }
      })
    }

    const handleImportFromWebsite = async () => {
      const url = window.prompt("Enter an image address or a web page to import images from (https://…):", "")
      if (!url || !url.trim()) return
      const trimmed = url.trim()

      // Unpack Google Image redirect / query parameters if present (e.g. google.com/imgres?imgurl=...)
      let candidateUrl = trimmed
      try {
        const u = new URL(trimmed)
        for (const p of ["imgurl", "image_url", "mediaurl", "img_url"]) {
          const val = u.searchParams.get(p)
          if (val && (/\.(jpg|jpeg|png|webp|gif|svg|avif)/i.test(val) || val.startsWith("http"))) {
            candidateUrl = decodeURIComponent(val)
            break
          }
        }
      } catch {}

      // Direct image URL detection (including URLs with query params); no data:/blob: URLs.
      const isDirectImage = /^https?:\/\//i.test(candidateUrl) && (
        /\.(jpg|jpeg|png|webp|gif|svg|avif)($|\?)/i.test(candidateUrl) ||
        candidateUrl.includes("images.unsplash.com") ||
        candidateUrl.includes("wikimedia.org") ||
        candidateUrl.includes("cloudinary.com") ||
        candidateUrl.includes("googleusercontent.com") ||
        candidateUrl.includes("pinimg.com") ||
        candidateUrl.includes("staticflickr.com") ||
        candidateUrl.includes("/uploads/") ||
        candidateUrl.includes("/destinations/"))

      if (isDirectImage) {
        addItemImages([candidateUrl])
        showToast("Image imported successfully!")
        return
      }

      showToast("Importing website details & images...")
      try {
        const extracted = await itineraryDocsApi.extractSite(candidateUrl)
        const extractedImages = (extracted?.images || []).filter(img => !isStockPlaceholder(img))
        if (extractedImages.length > 0) {
          addItemImages(extractedImages, it => {
            const updates = {}
            if (extracted.title && (!it.title || ["Accommodation", "Hotel Check-in", "Activity", "Image"].includes(it.title))) updates.title = extracted.title
            if (extracted.description && !it.description) updates.description = extracted.description
            if (extracted.website && !it.website) updates.website = extracted.website
            if (extracted.phone && !it.phone) updates.phone = extracted.phone
            return updates
          })
          showToast("Imported successfully from website!")
        } else {
          showToast("No images found at this link. Please enter a direct image address or upload a file.")
        }
      } catch (err) {
        console.warn("Website extraction failed:", err)
        showToast("Could not extract images from this link. Please enter a direct image URL or upload a file.")
      }
    }

    const selectableIcons = getSelectableIconsForType(item.type)

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Header Block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, borderBottom: "1px solid #F1F5F9", paddingBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#1E293B" }}>Edit item</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <button onClick={() => { setEditingItemSectionId(null); setEditingItemIndex(null) }} aria-label="Close item editor" style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B", padding: 0 }}>
                <X size={20} />
              </button>
            </div>
          </div>
          {item.type !== "text" && item.type !== "highlight" && item.type !== "image" && item.type !== "bookingButton" && (
            <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#475569", fontSize: "0.9rem", fontWeight: 500 }}>
              <span>{item.type.charAt(0).toUpperCase() + item.type.slice(1)}</span>
            </div>
          )}
        </div>

        {/* Icon selector if applicable (a transport item's icon follows its mode) */}
        {selectableIcons.length > 0 && !(item.type === "transport" && getTransportMode(item)) && (
          <div style={{ position: "relative" }}>
            <label style={fieldLabelStyle}>Icon</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {selectableIcons.map(ic => (
                <button
                  key={ic.name}
                  type="button"
                  onClick={() => updateItem({ icon: ic.name })}
                  style={{
                    width: 36, height: 36, borderRadius: "50%",
                    border: item.icon === ic.name ? "2px solid #1E293B" : "1px solid #E2E8F0",
                    background: "#fff",
                    color: "#475569",
                    fontSize: "1rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                    outline: "none"
                  }}
                >
                  <ItineraryIcon name={ic.name} size={17} />
                </button>
              ))}
              <span 
                onClick={() => setIsMoreIconsOpen(prev => !prev)}
                style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748B", cursor: "pointer", marginLeft: 6, display: "inline-flex", alignItems: "center", gap: 2 }}
              >
                More <ChevronDown size={13} style={{ transform: isMoreIconsOpen ? "rotate(180deg)" : "none" }} />
              </span>
            </div>

            {/* Expanded Icons Popover Menu */}
            {isMoreIconsOpen && (
              <div style={{
                position: "absolute", left: 0, right: 0, top: 64, zIndex: 100,
                background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8,
                boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)", padding: 16,
                maxHeight: 300, overflowY: "auto"
              }}>
                {Object.entries(ALL_ICONS_BY_CATEGORY).map(([category, itemsList]) => (
                  <div key={category} style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{category}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
                      {itemsList.map(ic => (
                        <button
                          key={ic.name}
                          type="button"
                          onClick={() => {
                            updateItem({ icon: ic.name })
                            setIsMoreIconsOpen(false)
                          }}
                          style={{
                            width: 32, height: 32, borderRadius: "50%",
                            border: item.icon === ic.name ? "2px solid #1E293B" : "1px solid #E2E8F0",
                            background: "#fff",
                            color: "#475569",
                            fontSize: "0.95rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                            outline: "none"
                          }}
                        >
                          <ItineraryIcon name={ic.name} size={16} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Dynamic Fields */}
        {(() => {
          switch (item.type) {
            case "accommodation":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Accommodation</label>
                    <button 
                      type="button" 
                      onClick={() => { const el = document.getElementById(`addr-search-${item.id}`); if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }) } }}
                      title="Search the address field below"
                      style={{ 
                        width: "100%", height: 42, background: "#2C3E50", color: "#fff", 
                        fontWeight: 600, border: "none", borderRadius: 8, cursor: "pointer",
                        fontSize: "0.88rem", display: "flex", alignItems: "center", justifyContent: "center"
                      }}
                    >
                      Search and Add
                    </button>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    <LocationSearchInput
                      inputId={`addr-search-${item.id}`}
                      value={item.address || ""}
                      onChange={val => updateItem({ address: val })}
                      onSelectPlace={place => {
                        updateItem({
                          address: place.address,
                          latitude: place.lat,
                          longitude: place.lon,
                          ...(item.title ? {} : { title: place.name })
                        })
                      }}
                      placeholder="Search address or hotel..."
                    />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Check in date <span onClick={() => updateItem({ checkInHideDate: !item.checkInHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.checkInHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.checkInDate || ""} onChange={e => updateItem({ checkInDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Check in time</label>
                      <input type="time" value={item.checkInTime || ""} onChange={e => updateItem({ checkInTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Check out date <span onClick={() => updateItem({ checkOutHideDate: !item.checkOutHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.checkOutHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.checkOutDate || ""} onChange={e => updateItem({ checkOutDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Check out time</label>
                      <input type="time" value={item.checkOutTime || ""} onChange={e => updateItem({ checkOutTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Room type</label>
                    <input value={item.roomType || ""} onChange={e => updateItem({ roomType: e.target.value })} style={sidebarInputStyle} placeholder="Enter room type" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Phone number</label>
                    <input value={item.phone || ""} onChange={e => updateItem({ phone: e.target.value })} style={sidebarInputStyle} placeholder="Enter phone number" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Website</label>
                    <input value={item.website || ""} onChange={e => updateItem({ website: e.target.value })} style={sidebarInputStyle} placeholder="Enter website" />
                  </div>
                </>
              )
            case "activity":
              return (
                <>
                    <button 
                      type="button" 
                      onClick={() => { const el = document.getElementById(`addr-search-${item.id}`); if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }) } }}
                      title="Search the address field below"
                      style={{ 
                        width: "100%", height: 42, border: "1.5px solid #E2E8F0", borderRadius: 8,
                        background: "#F8FAFC", color: "#475569", fontWeight: 600, fontSize: "0.88rem",
                        cursor: "pointer", outline: "none", display: "flex", alignItems: "center", justifyContent: "center"
                      }}
                    >
                      Search and Add Attraction
                    </button>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    <LocationSearchInput
                      inputId={`addr-search-${item.id}`}
                      value={item.address || ""}
                      onChange={val => updateItem({ address: val })}
                      onSelectPlace={place => {
                        updateItem({
                          address: place.address,
                          latitude: place.lat,
                          longitude: place.lon,
                          ...(item.title ? {} : { title: place.name })
                        })
                      }}
                      placeholder="Search attraction or location..."
                    />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Date <span onClick={() => updateItem({ hideDate: !item.hideDate })} style={hideToggleStyle}>{item.hideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.date || ""} onChange={e => updateItem({ date: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Time</label>
                      <input type="time" value={item.time || ""} onChange={e => updateItem({ time: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Duration</label>
                    <input value={item.duration || ""} onChange={e => updateItem({ duration: e.target.value })} style={sidebarInputStyle} placeholder="e.g. 1 hour 30 minutes, 30-60 minutes" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Phone number</label>
                    <input value={item.phone || ""} onChange={e => updateItem({ phone: e.target.value })} style={sidebarInputStyle} placeholder="Enter phone number" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Website</label>
                    <input value={item.website || ""} onChange={e => updateItem({ website: e.target.value })} style={sidebarInputStyle} placeholder="Enter website" />
                  </div>
                </>
              )
            case "meal":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Restaurant</label>
                    <button 
                      type="button" 
                      onClick={() => { const el = document.getElementById(`addr-search-${item.id}`); if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }) } }}
                      title="Search the address field below"
                      style={{ 
                        width: "100%", height: 42, background: "#2C3E50", color: "#fff", 
                        fontWeight: 600, border: "none", borderRadius: 8, cursor: "pointer",
                        fontSize: "0.88rem", display: "flex", alignItems: "center", justifyContent: "center"
                      }}
                    >
                      Search and Add
                    </button>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    <LocationSearchInput
                      inputId={`addr-search-${item.id}`}
                      value={item.address || ""}
                      onChange={val => updateItem({ address: val })}
                      onSelectPlace={place => {
                        updateItem({
                          address: place.address,
                          latitude: place.lat,
                          longitude: place.lon,
                          ...(item.title ? {} : { title: place.name })
                        })
                      }}
                      placeholder="Search restaurant or place..."
                    />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Date <span onClick={() => updateItem({ hideDate: !item.hideDate })} style={hideToggleStyle}>{item.hideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.date || ""} onChange={e => updateItem({ date: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Time</label>
                      <input type="time" value={item.time || ""} onChange={e => updateItem({ time: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Phone number</label>
                    <input value={item.phone || ""} onChange={e => updateItem({ phone: e.target.value })} style={sidebarInputStyle} placeholder="Enter phone number" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Website</label>
                    <input value={item.website || ""} onChange={e => updateItem({ website: e.target.value })} style={sidebarInputStyle} placeholder="Enter website" />
                  </div>
                </>
              )
            case "transport": {
              const currentMode = getTransportMode(item)
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle} htmlFor={`transport-mode-${item.id}`}>Transport mode</label>
                    <select
                      id={`transport-mode-${item.id}`}
                      data-testid="transport-mode-select"
                      value={currentMode ? currentMode.value : ""}
                      onChange={e => {
                        const mode = TRANSPORT_MODES.find(m => m.value === e.target.value)
                        // The icon follows the mode (client 2.16).
                        updateItem(mode ? { transportMode: mode.value, icon: mode.icon } : { transportMode: "" })
                      }}
                      style={sidebarInputStyle}
                    >
                      <option value="">Choose a mode…</option>
                      {TRANSPORT_MODES.map(m => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Departure address</label>
                    <LocationSearchInput
                      value={item.depAddress || ""}
                      onChange={val => updateItem({ depAddress: val })}
                      onSelectPlace={place => {
                        updateItem({
                          depAddress: place.address,
                          depLat: place.lat,
                          depLon: place.lon
                        })
                      }}
                      placeholder="Search departure address..."
                    />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Departure date <span onClick={() => updateItem({ depHideDate: !item.depHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.depHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.depDate || ""} onChange={e => updateItem({ depDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Departure time</label>
                      <input type="time" value={item.depTime || ""} onChange={e => updateItem({ depTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  
                  <div>
                    <label style={fieldLabelStyle}>Destination address</label>
                    <LocationSearchInput
                      value={item.arrAddress || ""}
                      onChange={val => updateItem({ arrAddress: val })}
                      onSelectPlace={place => {
                        updateItem({
                          arrAddress: place.address,
                          arrLat: place.lat,
                          arrLon: place.lon
                        })
                      }}
                      placeholder="Search destination address..."
                    />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Arrival date <span onClick={() => updateItem({ arrHideDate: !item.arrHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.arrHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.arrDate || ""} onChange={e => updateItem({ arrDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Arrival time</label>
                      <input type="time" value={item.arrTime || ""} onChange={e => updateItem({ arrTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                </>
              )
            }
            case "flight":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Flight</label>
                    <button 
                      type="button" 
                      onClick={() => {
                        if (item.depAirportCode) setFlightOrigin(item.depAirportCode.toUpperCase())
                        if (item.arrAirportCode) setFlightDestination(item.arrAirportCode.toUpperCase())
                        if (item.depDate) setFlightDate(item.depDate)
                        setFlightModalTab("live")
                        setIsFlightSearchModalOpen(true)
                      }}
                      style={{ 
                        width: "100%", height: 42, background: "#2C3E50", color: "#fff", 
                        fontWeight: 600, border: "none", borderRadius: 8, cursor: "pointer",
                        fontSize: "0.88rem", display: "flex", alignItems: "center", justifyContent: "center",
                        gap: 8, transition: "background 0.15s"
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = "#1E293B"}
                      onMouseLeave={(e) => e.currentTarget.style.background = "#2C3E50"}
                    >
                      <Search size={15} /> Search and Add Flight
                    </button>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Airline</label>
                      <input value={item.airline || ""} onChange={e => updateItem({ airline: e.target.value })} style={sidebarInputStyle} placeholder="Airline name" />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Flight number</label>
                      <input value={item.flightNumber || ""} onChange={e => updateItem({ flightNumber: e.target.value })} style={sidebarInputStyle} placeholder="e.g. AA123" />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Departure airport (Search code or city)</label>
                    <AirportAutocompleteInput
                      value={item.depAirportCode || ""}
                      placeholder="e.g. JFK, LHR, CDG, KEF..."
                      onChange={(code) => updateItem({ depAirportCode: code })}
                      onSelectAirport={(airport) => {
                        updateItem({
                          depAirportCode: airport.code,
                          depAirportName: `${airport.name} (${airport.city}, ${airport.country})`,
                          title: (!item.title || item.title === "Flight" || item.title.startsWith("Flight:"))
                            ? `Flight: ${airport.city} (${airport.code}) → ${item.arrAirportCode || "Destination"}`
                            : item.title
                        })
                      }}
                    />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Departure airport name</label>
                    <input value={item.depAirportName || ""} onChange={e => updateItem({ depAirportName: e.target.value })} style={sidebarInputStyle} placeholder="Enter departure airport name" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Departure date <span onClick={() => updateItem({ depHideDate: !item.depHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.depHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.depDate || ""} onChange={e => updateItem({ depDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Departure time</label>
                      <input type="time" value={item.depTime || ""} onChange={e => updateItem({ depTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Arrival airport (Search code or city)</label>
                    <AirportAutocompleteInput
                      value={item.arrAirportCode || ""}
                      placeholder="e.g. KEF, JFK, CDG, BCN..."
                      onChange={(code) => updateItem({ arrAirportCode: code })}
                      onSelectAirport={(airport) => {
                        updateItem({
                          arrAirportCode: airport.code,
                          arrAirportName: `${airport.name} (${airport.city}, ${airport.country})`,
                          title: (!item.title || item.title === "Flight" || item.title.startsWith("Flight:"))
                            ? `Flight: ${item.depAirportCode || "Origin"} → ${airport.city} (${airport.code})`
                            : item.title
                        })
                      }}
                    />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Arrival airport name</label>
                    <input value={item.arrAirportName || ""} onChange={e => updateItem({ arrAirportName: e.target.value })} style={sidebarInputStyle} placeholder="Enter arrival airport name" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Arrival date <span onClick={() => updateItem({ arrHideDate: !item.arrHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.arrHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.arrDate || ""} onChange={e => updateItem({ arrDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Arrival time</label>
                      <input type="time" value={item.arrTime || ""} onChange={e => updateItem({ arrTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>

                  {/* Toggle flights subscription updates */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "14px 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem", color: "#374151", fontWeight: 500 }}>
                      <span>Subscribe to flights updates</span>
                      <span style={{ fontSize: "0.68rem", color: "#64748B", cursor: "pointer", border: "1px solid #CBD5E1", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }} title="Get real-time updates about flight status changes">i</span>
                    </div>
                    <div 
                      onClick={() => updateItem({ subscribeUpdates: !item.subscribeUpdates })}
                      style={{ 
                        width: 42, height: 22, borderRadius: 11, 
                        background: item.subscribeUpdates ? "#2563EB" : "#CBD5E1", 
                        position: "relative", cursor: "pointer", transition: "background 0.2s" 
                      }}
                    >
                      <div style={{ 
                        width: 16, height: 16, borderRadius: "50%", background: "#fff",
                        position: "absolute", top: 3, left: item.subscribeUpdates ? 23 : 3,
                        transition: "left 0.2s"
                      }} />
                    </div>
                  </div>
                </>
              )
            case "bookingButton": {
              return (
                <>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <label style={{ ...fieldLabelStyle, marginBottom: 0 }}>Button label</label>
                      <span style={{ fontSize: "0.78rem", color: "#94A3B8" }}>{62 - (item.buttonText ?? "").length}</span>
                    </div>
                    {/* Any text, including empty (client 2.3: no snap back to "Book Now"). */}
                    <input 
                      value={item.buttonText ?? ""} 
                      onChange={e => updateItem({ buttonText: e.target.value.slice(0, 62) })} 
                      style={sidebarInputStyle} 
                      placeholder="Book Now"
                      aria-label="Button label"
                      data-testid="booking-label-input"
                    />
                    {!(item.buttonText || "").trim() && (
                      <span style={{ fontSize: "0.72rem", color: "#64748B", marginTop: 4, display: "block" }}>Empty: the button shows "Book Now".</span>
                    )}
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Button link (optional)</label>
                    <input
                      value={item.buttonUrl ?? ""}
                      onChange={e => updateItem({ buttonUrl: e.target.value })}
                      style={sidebarInputStyle}
                      placeholder="https://… (empty: opens the booking request form)"
                      aria-label="Button link"
                    />
                    {(item.buttonUrl || "").trim() && !normalizeUrl(item.buttonUrl) && (
                      <span style={{ fontSize: "0.72rem", color: "#B45309", marginTop: 4, display: "block" }}>Not a valid web address: the traveller page will open the booking request form instead.</span>
                    )}
                  </div>

                  <div>
                    <label style={{ ...fieldLabelStyle, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>Highlight color</span>
                      <span style={{ fontSize: "0.68rem", color: "#64748B", cursor: "pointer", border: "1px solid #CBD5E1", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }} title="Customize the background color accent of this button">i</span>
                    </label>
                    <div 
                      onClick={() => setShowColorPicker(prev => !prev)}
                      style={{ display: "flex", alignItems: "center", gap: 10, ...sidebarInputStyle, padding: "0 10px", background: "#fff", cursor: "pointer" }}
                    >
                      <div style={{ width: 18, height: 18, borderRadius: "50%", background: item.highlightColor || "#334155", border: "1px solid #CBD5E1" }} />
                      <span style={{ fontSize: "0.85rem", color: "#374151" }}>{item.highlightColor || "#334155"}</span>
                    </div>
                    {showColorPicker && (
                      <div style={{ marginTop: 8, padding: 12, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
                          {[
                            "#334155", "#1E293B", "#2563EB", "#0284C7", 
                            "#059669", "#D97706", "#DC2626", "#7C3AED", 
                            "#000000", "#4F46E5", "#0D9488", "#BE185D"
                          ].map(hex => (
                            <div 
                              key={hex}
                              onClick={() => updateItem({ highlightColor: hex })}
                              style={{ 
                                width: 26, height: 26, borderRadius: "50%", background: hex, 
                                cursor: "pointer", 
                                border: (item.highlightColor || "#334155") === hex ? "2px solid #2563EB" : "1.5px solid #CBD5E1",
                                boxShadow: (item.highlightColor || "#334155") === hex ? "0 0 0 2px rgba(37,99,235,0.3)" : "none"
                              }}
                            />
                          ))}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <input 
                            type="color" 
                            value={/^#[0-9a-f]{6}$/i.test(item.highlightColor || "") ? item.highlightColor : "#334155"} 
                            onChange={e => updateItem({ highlightColor: e.target.value })}
                            style={{ width: 34, height: 34, border: "none", borderRadius: 6, cursor: "pointer", padding: 0 }}
                          />
                          {/* Free typing ("#12…") without snapping back; invalid values fall back to the default colour for display only. */}
                          <input 
                            type="text" 
                            value={item.highlightColor ?? ""} 
                            onChange={e => updateItem({ highlightColor: e.target.value })}
                            placeholder="#334155"
                            aria-label="Hex colour"
                            data-testid="booking-hex-input"
                            style={{ ...sidebarInputStyle, height: 34, padding: "0 8px", fontSize: "0.82rem", flex: 1, borderColor: (item.highlightColor && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(item.highlightColor)) ? "#F59E0B" : undefined }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Button text</label>
                    <select 
                      value={item.buttonTextTheme || "Light"} 
                      onChange={e => updateItem({ buttonTextTheme: e.target.value })} 
                      style={{ ...sidebarInputStyle, appearance: "none", backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: "no-repeat", backgroundPosition: "right 14px top 50%", backgroundSize: "10px auto" }}
                    >
                      <option value="Light">Light</option>
                      <option value="Dark">Dark</option>
                    </select>
                  </div>
                </>
              )
            }
            case "highlight":
              return (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div>
                    <label style={fieldLabelStyle}>Title / Note Heading</label>
                    <input 
                      value={item.title || ""} 
                      onChange={e => updateItem({ title: e.target.value })} 
                      style={sidebarInputStyle} 
                      placeholder="e.g. Important Notice, Highlight, Tip..." 
                    />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Color</label>
                    <div style={{ display: "flex", gap: 10 }}>
                      {[
                        { hex: "#F1F5F9", name: "gray" },
                        { hex: "#E0F2FE", name: "blue" },
                        { hex: "#DCFCE7", name: "green" },
                        { hex: "#FEF9C3", name: "yellow" },
                        { hex: "#FCE7F3", name: "pink" },
                        { hex: "#FFFFFF", name: "white" }
                      ].map(col => {
                        const isActive = (item.highlightColor || "#FFFBEB") === col.hex;
                        return (
                          <div
                            key={col.hex}
                            onClick={() => updateItem({ highlightColor: col.hex })}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: "50%",
                              background: col.hex,
                              border: isActive ? "2px solid #2563EB" : "1.5px solid #CBD5E1",
                              cursor: "pointer",
                              transition: "all 0.15s"
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              )
            case "video":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Video Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} placeholder="e.g. Architectural Drone Tour" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Video URL (YouTube, Vimeo, MP4)</label>
                    <input value={item.videoUrl || ""} onChange={e => updateItem({ videoUrl: e.target.value })} style={sidebarInputStyle} placeholder="https://www.youtube.com/watch?v=..." />
                  </div>
                </>
              )
            case "attachment":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Attach Document File</label>
                    <input 
                      type="file" 
                      ref={attachmentFileInputRef} 
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,application/pdf"
                      data-testid="attachment-file-input"
                      onChange={(e) => handleAttachmentFileUpload(e, secIdForItem, itemIdForItem, itemIndexForItem)}
                      style={{ display: "none" }}
                    />
                    {item.attachmentUrl ? (
                      <div style={{ border: "1.5px solid #BFDBFE", background: "#EFF6FF", borderRadius: 8, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                            <FileText size={18} style={{ flexShrink: 0, color: "#2563EB" }} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#1E3A8A", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                                {item.attachmentName || item.title || "Uploaded Document"}
                              </div>
                              {getAttachmentSizeLabel(item) && <div style={{ fontSize: "0.72rem", color: "#64748B" }}>{getAttachmentSizeLabel(item)}</div>}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateItem({ attachmentUrl: "", attachmentName: "", attachmentSize: "", attachmentBytes: null })}
                            style={{ background: "transparent", border: "none", color: "#EF4444", cursor: "pointer", fontSize: "0.78rem", fontWeight: 600 }}
                          >
                            Remove
                          </button>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => handleOpenOrDownloadAttachment(item.attachmentUrl, item.attachmentName || item.title || "document", false)}
                            style={{ flex: 1, height: 32, background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 4 }}
                          >
                            <ExternalLink size={13} /> Preview / Open
                          </button>
                          <button
                            type="button"
                            onClick={() => attachmentFileInputRef.current?.click()}
                            style={{ height: 32, padding: "0 12px", background: "#fff", color: "#374151", border: "1px solid #CBD5E1", borderRadius: 6, fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}
                          >
                            Replace
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => attachmentFileInputRef.current?.click()}
                        disabled={isAttachmentUploading}
                        style={{
                          width: "100%",
                          padding: "16px 12px",
                          border: "2px dashed #93C5FD",
                          borderRadius: 8,
                          background: "#F8FAFC",
                          color: "#1D4ED8",
                          cursor: isAttachmentUploading ? "wait" : "pointer",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          fontWeight: 600,
                          fontSize: "0.85rem",
                          transition: "all 0.15s"
                        }}
                      >
                        <Upload size={20} color="#2563EB" />
                        <span>{isAttachmentUploading ? "Uploading document..." : "+ Upload Document (PDF, DOCX, etc.)"}</span>
                        <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 400 }} data-testid="attachment-limit">PDF, Word, Excel, PowerPoint, TXT or CSV · max {uploadLimits.max_upload_mb} MB</span>
                      </button>
                    )}
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Document Title / File Name</label>
                    <input 
                      value={item.attachmentName || item.title || ""} 
                      onChange={e => updateItem({ attachmentName: e.target.value, title: e.target.value })} 
                      style={sidebarInputStyle} 
                      placeholder="e.g. Travel_Insurance_Policy.pdf" 
                    />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Document URL / Link (Optional Manual Link)</label>
                    <input 
                      value={item.attachmentUrl || ""} 
                      onChange={e => updateItem({ attachmentUrl: e.target.value })} 
                      style={sidebarInputStyle} 
                      placeholder="https://... or uploaded file URL" 
                    />
                  </div>
                </>
              )
            case "link": {
              const safeUrl = normalizeExternalUrl(item.linkUrl)
              return (
                <>
                  <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: 12, fontSize: "0.82rem", color: "#166534", lineHeight: 1.5 }}>
                    <Lightbulb size={13} style={INLINE_ICON} /><strong>Resource Link:</strong> Adds an external link button directing travelers to external resources (official ticket portals, museum guides, transit maps) in a new browser tab without leaving the itinerary.
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Link Button Label</label>
                    <input 
                      value={item.linkTitle ?? item.title ?? ""} 
                      onChange={e => updateItem({ linkTitle: e.target.value, title: e.target.value })} 
                      style={sidebarInputStyle} 
                      placeholder="e.g. Official Museum Tickets & Hours" 
                    />
                  </div>
                  {!safeUrl && (
                    <div data-testid="link-url-warning" style={{ display: "flex", gap: 8, alignItems: "flex-start", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px", fontSize: "0.8rem", color: "#92400E", lineHeight: 1.45 }}>
                      <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{(item.linkUrl || "").trim() ? "This is not a valid web address." : "Add a destination URL."} The button is hidden on the traveller page until a full web address (e.g. https://www.louvre.fr) is entered.</span>
                    </div>
                  )}
                  <div>
                    <label style={fieldLabelStyle}>Destination URL (Web Address)</label>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input 
                        value={item.linkUrl || ""} 
                        onChange={e => updateItem({ linkUrl: e.target.value })} 
                        style={{ ...sidebarInputStyle, flex: 1 }} 
                        placeholder="e.g. https://louvre.fr or example.com" 
                      />
                      {safeUrl && (
                        <button
                          type="button"
                          onClick={() => window.open(safeUrl, "_blank", "noopener,noreferrer")}
                          style={{ height: 38, padding: "0 12px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 6, color: "#2563EB", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}
                          title="Open URL in new tab"
                        >
                          <ExternalLink size={13} /> Test
                        </button>
                      )}
                    </div>
                    <span style={{ fontSize: "0.72rem", color: "#64748B", marginTop: 4, display: "block" }}>
                      {safeUrl ? <>Opens <strong>{safeUrl}</strong> in a new tab.</> : "https:// is added automatically when omitted."}
                    </span>
                  </div>
                </>
              )
            }
            case "map":
              return (
                <div key={`map-editor-group-${item.id || editingItemIndex}`} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <label style={fieldLabelStyle}>Location Title</label>
                    <input 
                      key={`map-item-title-input-${item.id || editingItemIndex}`}
                      value={item.title || ""} 
                      onChange={e => updateItem({ title: e.target.value })} 
                      style={sidebarInputStyle} 
                      placeholder="e.g. Meeting Point at Plaza" 
                    />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address or Coordinates</label>
                    <LocationSearchInput
                      key={`map-item-loc-input-${item.id || editingItemIndex}`}
                      value={item.address || ""}
                      onChange={val => updateItem({ address: val })}
                      onSelectPlace={place => {
                        updateItem({
                          address: place.address,
                          latitude: place.lat,
                          longitude: place.lon,
                          ...(item.title ? {} : { title: place.name })
                        })
                      }}
                      placeholder="Search address, landmark, or city..."
                    />
                  </div>
                </div>
              )
            case "image":
              return (
                <div>
                  <label style={fieldLabelStyle}>Image Title / Caption</label>
                  <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} placeholder="Image title or caption" />
                </div>
              )
            case "text":
            case "information":
              return (
                <div>
                  <label style={fieldLabelStyle}>Title</label>
                  <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} placeholder="Title (optional)" />
                </div>
              )
            default:
              return (
                <div>
                  <label style={fieldLabelStyle}>Title</label>
                  <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                </div>
              )
          }
        })()}

        {item.type !== "image" && item.type !== "bookingButton" && (
          <div>
            <label style={fieldLabelStyle}>{item.type === "text" ? "Text" : "Description"}</label>
            {/* Format text simulated toolbar */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#F1F5F9", border: "1px solid #E2E8F0", borderBottom: "none", borderTopLeftRadius: 8, borderTopRightRadius: 8, padding: "6px 12px" }}>
              <div style={{ display: "flex", gap: 12, color: "#475569", fontSize: "0.9rem", fontWeight: 600 }}>
                <span onClick={() => applyFormat("bold")} style={{ cursor: "pointer" }} title="Bold">B</span>
                <span onClick={() => applyFormat("italic")} style={{ cursor: "pointer", fontStyle: "italic" }} title="Italic">I</span>
                <span onClick={() => applyFormat("underline")} style={{ cursor: "pointer", textDecoration: "underline" }} title="Underline">U</span>
                <span onClick={() => applyFormat("strike")} style={{ cursor: "pointer", textDecoration: "line-through" }} title="Strikethrough">S</span>
                <span onClick={() => applyFormat("bullet")} style={{ cursor: "pointer", display: "flex", alignItems: "center" }} title="Bulleted List"><List size={16} /></span>
                <span onClick={() => applyFormat("number")} style={{ cursor: "pointer", display: "flex", alignItems: "center" }} title="Numbered List"><ListOrdered size={16} /></span>
                <span onClick={() => applyFormat("link")} style={{ cursor: "pointer", display: "flex", alignItems: "center" }} title="Insert Link"><LinkIcon size={15} /></span>
                <span onClick={() => applyFormat("emoji")} style={{ cursor: "pointer", display: "flex", alignItems: "center" }} title="Emoji"><Smile size={16} /></span>
              </div>
              <button 
                type="button"
                onClick={handleAiEnhance}
                disabled={isAiGenerating}
                style={{ height: 26, padding: "0 10px", background: "#8B5CF6", color: "#fff", border: "none", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, cursor: isAiGenerating ? "wait" : "pointer" }}
              >
                {isAiGenerating ? "Drafting..." : <><Sparkles size={12} /> AI</>}
              </button>
            </div>
            {/* Emoji popover */}
            {showEmojiPicker && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6, padding: 8, background: "#fff", border: "1px solid #E2E8F0", borderBottom: "none" }}>
                {["📍", "🏛️", "⭐", "✨", "🏨", "🍽️", "✈️", "🚗", "🗺️", "🎒", "⏳", "📅", "😊", "🏷️", "📸", "💡"].map(em => (
                  <button 
                    key={em} 
                    type="button" 
                    onClick={() => { applyEmoji(em); setShowEmojiPicker(false); }}
                    style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", padding: 4 }}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
            <textarea 
              ref={descriptionTextareaRef}
              value={item.description || item.highlightText || ""} 
              onChange={e => updateItem({ description: e.target.value, highlightText: e.target.value })} 
              onBlur={e => {
                // [label](url) links get a full web address (no relative admin routes).
                const fixed = normalizeInlineLinks(e.target.value)
                if (fixed !== e.target.value) updateItem({ description: fixed, highlightText: fixed })
              }}
              style={{ ...sidebarInputStyle, height: 140, borderTopLeftRadius: 0, borderTopRightRadius: 0, resize: "vertical", padding: 10 }}
              placeholder={item.type === "highlight" ? "Callout highlight message..." : "Enter details..."}
            />
          </div>
        )}

        {/* Image Upload box */}
        {(item.type === "accommodation" || item.type === "activity" || item.type === "meal" || item.type === "transport" || item.type === "flight" || item.type === "image") && (
          <div>
            <label style={fieldLabelStyle}>Image(s)</label>
            <input 
              type="file" 
              ref={itemFileInputRef} 
              accept="image/*" 
              multiple 
              onChange={handleItemImageUpload} 
              style={{ display: "none" }} 
            />

            {(() => {
              const validItemImages = (item.images && item.images.length > 0 ? item.images : (item.image ? [item.image] : [])).filter(Boolean).filter(img => !isStockPlaceholder(img))
              return validItemImages.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                    {validItemImages.map((imgUrl, idx) => {
                      const isPrimary = (item.image === imgUrl) || (!item.image && idx === 0)
                      return (
                      <div 
                        key={idx} 
                        onClick={() => updateItem({ image: imgUrl })}
                        style={{ 
                          position: "relative", 
                          height: 80, 
                          borderRadius: 8, 
                          overflow: "hidden", 
                          border: isPrimary ? "2px solid #2563EB" : "1px solid #E2E8F0",
                          cursor: "pointer",
                          boxShadow: isPrimary ? "0 0 0 2px rgba(37,99,235,0.2)" : "none"
                        }}
                        title="Click to set as primary display image"
                      >
                        <img 
                          src={imgUrl} 
                          alt="" 
                          referrerPolicy="no-referrer"
                          onError={e => { 
                            e.currentTarget.onerror = null; 
                            e.currentTarget.style.display = "none";
                            if (e.currentTarget.nextElementSibling && e.currentTarget.nextElementSibling.classList.contains("img-error-fallback")) {
                              e.currentTarget.nextElementSibling.style.display = "flex";
                            }
                          }}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                        />
                        <div 
                          className="img-error-fallback"
                          style={{ display: "none", width: "100%", height: "100%", background: "#F1F5F9", color: "#64748B", fontSize: "0.68rem", fontWeight: 600, alignItems: "center", justifyContent: "center", flexDirection: "column", padding: "6px", textAlign: "center" }}
                        >
                          <AlertTriangle size={15} style={{ marginBottom: 2, color: "#D97706" }} />
                          <span>Image error</span>
                        </div>
                        {isPrimary && (
                          <div style={{ position: "absolute", bottom: 4, left: 4, background: "#2563EB", color: "#fff", fontSize: "0.62rem", fontWeight: 700, padding: "1px 6px", borderRadius: 4, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                            Primary
                          </div>
                        )}
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRemoveItemImage(idx)
                          }}
                          style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.65)", color: "#fff", border: "none", borderRadius: "50%", width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: "0.75rem" }}
                          title="Remove image"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )
                  })}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button 
                    type="button"
                    onClick={() => setMediaPicker({ target: "item", secId: secIdForItem, itemId: itemIdForItem, index: itemIndexForItem, multiple: true })}
                    disabled={itemImageUploading}
                    data-testid="item-add-more-images"
                    style={{ flex: 1, height: 36, border: "1.5px dashed #CBD5E1", borderRadius: 8, background: "#FAFBFD", color: "#334155", fontWeight: 600, fontSize: "0.8rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}
                  >
                    {itemImageUploading ? "Uploading..." : "+ Add more images"}
                  </button>
                  <button 
                    type="button"
                    onClick={handleImportFromWebsite}
                    style={{ height: 36, padding: "0 12px", border: "1px solid #E2E8F0", borderRadius: 8, background: "#fff", color: "#2563EB", fontWeight: 600, fontSize: "0.8rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    <LinkIcon size={13} /> URL
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div 
                  role="button"
                  tabIndex={0}
                  data-testid="item-add-image"
                  onClick={() => setMediaPicker({ target: "item", secId: secIdForItem, itemId: itemIdForItem, index: itemIndexForItem, multiple: true })}
                  onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setMediaPicker({ target: "item", secId: secIdForItem, itemId: itemIdForItem, index: itemIndexForItem, multiple: true }) } }}
                  style={{ border: "1.5px dashed #E2E8F0", borderRadius: 12, padding: "24px 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", background: "#FAFBFD", transition: "border-color 0.15s" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#2563EB"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "#E2E8F0"}
                >
                  <span style={{ fontSize: "1.5rem", color: "#64748B" }}>+</span>
                  <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#334155" }}>
                    {itemImageUploading ? "Uploading image..." : "Add image"}
                  </span>
                  <span style={{ fontSize: "0.7rem", color: "#64748B" }}>Upload · media library · website images (max {uploadLimits.max_image_mb} MB)</span>
                </div>
                <div style={{ textAlign: "center", margin: "10px 0", fontSize: "0.78rem", color: "#64748B" }}>or</div>
                <div 
                  onClick={handleImportFromWebsite}
                  style={{ textAlign: "center", fontSize: "0.82rem", color: "#2563EB", cursor: "pointer", fontWeight: 600 }}
                >
                  <LinkIcon size={13} style={INLINE_ICON} />Import from website
                </div>
              </div>
            )
          })()}
        </div>
        )}

        {/* Add Additional Content options grid */}
        <div style={{ marginTop: 12, borderTop: "1px solid #E2E8F0", paddingTop: 16 }}>
          <label style={{ ...fieldLabelStyle, marginBottom: 12 }}>Add additional content</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {[
              { label: "Text", icon: Type, type: "text" },
              { label: "Highlight", icon: Megaphone, type: "highlight" },
              { label: "Image", icon: Image, type: "image" },
              { label: "Video", icon: Play, type: "video" },
              { label: "Attachment", icon: Paperclip, type: "attachment" },
              { label: "Link", icon: LinkIcon, type: "link" },
              { label: "Map", icon: MapIcon, type: "map" },
              { label: "Booking Button", icon: MousePointerClick, type: "bookingButton" }
            ].map(sub => (
              <div 
                key={sub.label} 
                onClick={() => handleAddAdditionalContent(sub.type)}
                style={{ 
                  height: 74, 
                  border: "1px solid #E2E8F0", 
                  borderRadius: 8, 
                  display: "flex", 
                  flexDirection: "column", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  gap: 6, 
                  cursor: "pointer", 
                  background: "#fff",
                  transition: "all 0.15s"
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 4px 6px -1px rgba(37,99,235,0.1)" }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none" }}
              >
                <sub.icon size={20} style={{ color: "#475569" }} />
                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#475569" }}>{sub.label}</span>
              </div>
            ))}
          </div>
        </div>

        <button 
          onClick={async () => { 
            const ok = await saveNow()
            showToast(ok ? "Item changes saved" : "Could not save: your changes are kept in this browser, try Save again")
            setEditingItemSectionId(null); 
            setEditingItemIndex(null) 
          }}
          style={{ width: "100%", marginTop: 12, height: 40, background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
        >
          Done
        </button>
      </div>
    )
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "#F3F4F6", zIndex: 1000, display: "flex", flexDirection: "column", fontFamily: "inherit" }}>
      <style>{`
        @media print {
          body {
            background: #fff !important;
            color: #000 !important;
          }
          .no-print, 
          div[style*="height: 64"], 
          div[style*="height: 50"], 
          div[style*="width: 420"],
          button,
          .floating-actions-toolbar {
            display: none !important;
          }
          div[style*="position: fixed"] {
            position: static !important;
            height: auto !important;
            width: auto !important;
            display: block !important;
            background: #fff !important;
            z-index: auto !important;
          }
          #itinerary-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #fff !important;
            overflow: visible !important;
            display: block !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .itinerary-doc-card {
            max-width: 100% !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          div[style*="outline"] {
            outline: none !important;
          }
          .itinerary-section {
            border: none !important;
            box-shadow: none !important;
            margin-bottom: 0 !important;
            border-radius: 0 !important;
            page-break-inside: avoid;
            page-break-after: auto;
          }
        }
      `}</style>
      {/* Top bar */}
      <div className="no-print" style={{ height: 64, background: "#1F2937", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", color: "#fff", borderBottom: "1px solid #374151", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button 
            type="button"
            onClick={handleLeaveEditor} 
            style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit", fontSize: "0.9rem" }}
          >
            <ChevronLeft size={20} /> Back
          </button>
          <div style={{ width: 1, height: 24, background: "#4B5563" }} />
          <input 
            value={title} 
            onChange={e => {
              const newTitle = e.target.value
              const updatedSections = sections.map(s => {
                if (s.type === "title" || s.id === "sec-title") {
                  return { ...s, title: newTitle.toUpperCase() }
                }
                return s
              })
              updateState(updatedSections, newTitle)
            }} 
            style={{ background: "transparent", border: "none", color: "#fff", fontSize: "1.1rem", fontWeight: 600, outline: "none", width: 240 }}
          />
          <button onClick={undo} disabled={historyIndex <= 0} style={{ opacity: historyIndex <= 0 ? 0.4 : 1, background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><Undo size={18} /></button>
          <button onClick={redo} disabled={historyIndex >= history.length - 1} style={{ opacity: historyIndex >= history.length - 1 ? 0.4 : 1, background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><Redo size={18} /></button>
          <span data-testid="save-status" role="status" style={{ fontSize: "0.78rem", color: saveStatus === "Error" ? "#FCA5A5" : "#9CA3AF", marginLeft: 8, display: "inline-flex", alignItems: "center", gap: 4 }}>
            {saveStatus === "Saved" ? <><CloudCheck size={14} /> Saved</> : saveStatus === "Error" ? <><AlertTriangle size={14} /> Error: not saved</> : saveStatus}
          </span>
          <button
            type="button"
            data-testid="topbar-save"
            onClick={async () => {
              const ok = await saveNow()
              showToast(ok ? "Itinerary saved" : "Save failed: your changes are kept in this browser. Try again.")
            }}
            title="Save now and keep editing"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: 6, border: "1px solid #4B5563", background: saveStatus === "Error" ? "#B91C1C" : "transparent", color: "#fff", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, fontFamily: "inherit" }}
          >
            <Save size={14} /> {saveStatus === "Error" ? "Retry save" : "Save"}
          </button>
        </div>

        {/* Center tabs */}
        <div style={{ display: "inline-flex", background: "#374151", borderRadius: 8, padding: 2 }}>
          <button 
            onClick={() => setActiveTab("outline")}
            style={{ height: 32, padding: "0 16px", borderRadius: 6, border: "none", background: activeTab === "outline" ? "#1F2937" : "transparent", color: "#fff", fontWeight: 600, fontSize: "0.82rem", cursor: "pointer" }}
          >
            Outline
          </button>
          <button 
            onClick={() => setActiveTab("itinerary")}
            style={{ height: 32, padding: "0 16px", borderRadius: 6, border: "none", background: activeTab === "itinerary" ? "#1F2937" : "transparent", color: "#fff", fontWeight: 600, fontSize: "0.82rem", cursor: "pointer" }}
          >
            Itinerary
          </button>
        </div>

        {/* Right workspace actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button 
            onClick={() => setIsSettingsModalOpen(true)}
            style={{ background: "transparent", border: "none", color: "#F3F4F6", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 6, fontWeight: 500, padding: "6px 12px", borderRadius: 6, transition: "background 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.background = "#374151"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <Settings size={16} /> Settings
          </button>
          <button
            onClick={() => setIsBookingModalOpen(true)}
            title="Turn this itinerary into a trip, or connect it to an existing one"
            style={{ background: "transparent", border: "1px solid #4B5563", color: "#F3F4F6", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 6, fontWeight: 600, padding: "6px 12px", borderRadius: 6, transition: "background 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.background = "#374151"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <MousePointer size={16} /> {connectedTripId ? "Trip" : "Convert to trip"}
          </button>
          <button
            onClick={() => {
              autoSave(sections, title)
              setIsShareModalOpen(true)
            }}
            style={{ background: "#2563EB", border: "none", color: "#fff", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 6, fontWeight: 600, padding: "6px 14px", borderRadius: 6, transition: "background 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.background = "#1D4ED8"}
            onMouseLeave={e => e.currentTarget.style.background = "#2563EB"}
          >
            <Share2 size={16} /> Share
          </button>
        </div>
      </div>

      {/* Horizontal Navigation Bar */}
      {/* Horizontal Navigation Bar */}
      <div 
        className="no-print" 
        style={{ 
          height: 50, 
          background: "#fff", 
          borderBottom: "1px solid #E5E7EB", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "space-between", 
          padding: "0 24px", 
          flexShrink: 0, 
          fontFamily: "inherit",
          position: "relative",
          zIndex: 20
        }}
      >
        {/* Tabs */}
        <div
          className="hide-scrollbar tab-strip-fade"
          style={{
            display: "flex",
            gap: 22,
            overflowX: "auto",
            overflowY: "hidden",
            whiteSpace: "nowrap",
            height: "100%",
            alignItems: "center",
            flex: 1,
            minWidth: 0,
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            paddingRight: 48,
            marginRight: 12
          }}
        >
          {sections.map(sec => {
            const isTabActive = editingSection?.id === sec.id
            return (
              <a 
                key={sec.id} 
                href={`#${sec.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  setEditingSection(sec)
                  document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth" })
                }}
                style={{
                  fontSize: "0.78rem",
                  fontWeight: isTabActive ? 700 : 600,
                  color: isTabActive ? "#2563EB" : "#4B5563",
                  textDecoration: "none",
                  textTransform: "uppercase",
                  letterSpacing: "0.03em",
                  height: "100%",
                  display: "inline-flex",
                  alignItems: "center",
                  borderBottom: isTabActive ? "2px solid #2563EB" : "2px solid transparent",
                  transition: "all 0.15s",
                  cursor: "pointer",
                  padding: "0 2px"
                }}
                onMouseEnter={e => {
                  if (!isTabActive) e.currentTarget.style.color = "#111827"
                }}
                onMouseLeave={e => {
                  if (!isTabActive) e.currentTarget.style.color = "#4B5563"
                }}
              >
                {sec.title}
              </a>
            )
          })}
        </div>
        
        {/* Right Action Icons & Book Now CTA */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0, height: "100%" }}>
          <button
            type="button"
            onClick={() => setViewMode(prev => prev === "mobile" ? "desktop" : "mobile")}
            style={{
              height: 34,
              border: viewMode === "mobile" ? "1.5px solid #2563EB" : "1px solid #E5E7EB",
              background: viewMode === "mobile" ? "#EFF6FF" : "#fff",
              borderRadius: 6, 
              padding: "0 12px", 
              cursor: "pointer", 
              display: "inline-flex", 
              alignItems: "center", 
              gap: 6,
              color: viewMode === "mobile" ? "#2563EB" : "#4B5563", 
              fontSize: "0.8rem", 
              fontWeight: 600,
              transition: "all 0.15s",
              whiteSpace: "nowrap"
            }}
            title="Toggle Mobile Preview Mode"
          >
            <Smartphone size={15} style={{ flexShrink: 0 }} />
            <span>{viewMode === "mobile" ? "Mobile View On" : "Mobile View"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFeedbackModalOpen(true)}
            style={{
              height: 34,
              border: "1px solid #E5E7EB", 
              background: "#fff", 
              borderRadius: 6, 
              padding: "0 12px", 
              cursor: "pointer",
              display: "inline-flex", 
              alignItems: "center", 
              gap: 6, 
              color: "#4B5563", 
              fontSize: "0.8rem", 
              fontWeight: 600, 
              position: "relative",
              transition: "all 0.15s",
              whiteSpace: "nowrap"
            }}
            title="Feedback & Comments"
          >
            <MessageSquare size={15} style={{ flexShrink: 0 }} />
            <span>Feedback</span>
            {feedbackList.length > 0 && (
              <span style={{ 
                background: "#F97316", 
                color: "#fff", 
                borderRadius: "50%", 
                width: 18, 
                height: 18, 
                fontSize: "0.68rem", 
                fontWeight: 700, 
                display: "inline-flex", 
                alignItems: "center", 
                justifyContent: "center",
                lineHeight: 1,
                flexShrink: 0
              }}>
                {feedbackList.length}
              </span>
            )}
          </button>

          <button 
            type="button"
            onClick={() => handleDownloadBrochure("full")} 
            style={{ 
              height: 34,
              border: "1px solid #E5E7EB", 
              background: "#fff", 
              borderRadius: 6, 
              padding: "0 12px", 
              cursor: "pointer", 
              display: "inline-flex", 
              alignItems: "center", 
              gap: 6, 
              color: "#4B5563", 
              fontSize: "0.8rem", 
              fontWeight: 600,
              transition: "all 0.15s",
              whiteSpace: "nowrap"
            }} 
            title="Download PDF Brochure"
          >
            <FileText size={15} style={{ flexShrink: 0 }} />
            <span>Export</span>
          </button>

          
        </div>
      </div>

      {/* Editor Canvas workspace */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        
        {/* Content Workspace (Center) */}
        <div 
          id="itinerary-print-area" 
          style={{ 
            flex: 1, 
            overflowY: "auto", 
            background: "#F1F5F9",
            padding: viewMode === "mobile" ? "16px 8px" : "32px 36px",
            boxSizing: "border-box"
          }}
        >
          {activeTab === "outline" ? (
            renderOutlineView()
          ) : viewMode === "mobile" ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "24px 0", boxSizing: "border-box" }}>
              <div style={{ background: "#1E293B", color: "#fff", padding: "8px 20px", borderRadius: 20, fontSize: "0.82rem", fontWeight: 600, marginBottom: 16, display: "flex", alignItems: "center", gap: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.15)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Smartphone size={14} /> Smartphone View Preview Mode</span>
                <button onClick={() => setViewMode("desktop")} style={{ background: "#2563EB", border: "none", color: "#fff", borderRadius: 12, padding: "2px 10px", fontSize: "0.75rem", cursor: "pointer", fontWeight: 700 }}>
                  Exit Preview
                </button>
              </div>
              <div style={{ width: 385, height: 740, borderRadius: 36, border: "12px solid #1F2937", background: "#fff", overflowY: "auto", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)", position: "relative" }}>
                {/* Mobile camera notch */}
                <div style={{ position: "sticky", top: 0, width: 140, height: 20, background: "#1F2937", borderBottomLeftRadius: 12, borderBottomRightRadius: 12, margin: "0 auto", zIndex: 100 }} />
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {sections.map((sec, idx) => (
                    <React.Fragment key={sec.id}>
                      {renderSectionVisual(sec, idx)}
                      
                      {/* Mobile centered Add Section Divider */}
                      <div className="no-print" style={{ height: 40, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <div style={{ position: "absolute", left: 24, right: 24, height: 1, background: "#E5E7EB", zIndex: 1 }} />
                        <button 
                          onClick={() => {
                            setInsertAfterIndex(idx)
                            setIsAddSectionModalOpen(true)
                          }}
                          style={{
                            height: 28, padding: "0 12px", borderRadius: 14, border: "1.5px solid #E5E7EB",
                            background: "#fff", color: "#2563EB", fontWeight: 600, fontSize: "0.75rem",
                            cursor: "pointer", zIndex: 2, display: "flex", alignItems: "center", gap: 4,
                            boxShadow: "0 1px 3px rgba(0,0,0,0.05)", outline: "none"
                          }}
                        >
                          <Plus size={12} /> Add Section
                        </button>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="itinerary-doc-card" style={{ maxWidth: 1120, margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", background: "#fff", borderRadius: 12, boxShadow: "0 4px 20px rgba(0,0,0,0.06)", border: "1px solid #E2E8F0", overflow: "visible" }}>
              {sections.length === 0 ? (
                <div style={{ padding: "64px 32px", textAlign: "center", background: "#fff", borderRadius: 12 }}>
                  <p style={{ color: "#64748B", fontSize: "0.95rem", marginBottom: 16 }}>No sections added yet.</p>
                  <button 
                    onClick={() => {
                      setInsertAfterIndex(null)
                      setIsAddSectionModalOpen(true)
                    }}
                    style={{ padding: "10px 20px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontWeight: 600, cursor: "pointer" }}
                  >
                    + Add Your First Section
                  </button>
                </div>
              ) : (
                sections.map((sec, idx) => (
                  <React.Fragment key={sec.id}>
                    {renderSectionVisual(sec, idx)}
                    
                    {/* Centered Add Section Divider */}
                    <div className="no-print" style={{ height: 48, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ position: "absolute", left: 40, right: 40, height: 1, background: "#E5E7EB", zIndex: 1 }} />
                      <button 
                        onClick={() => {
                          setInsertAfterIndex(idx)
                          setIsAddSectionModalOpen(true)
                        }}
                        style={{
                          height: 32, padding: "0 16px", borderRadius: 16, border: "1.5px solid #E5E7EB",
                          background: "#fff", color: "#2563EB", fontWeight: 600, fontSize: "0.8rem",
                          cursor: "pointer", zIndex: 2, display: "flex", alignItems: "center", gap: 6,
                          boxShadow: "0 2px 4px rgba(0,0,0,0.05)", outline: "none"
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F0FDFA" }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.background = "#fff" }}
                      >
                        <Plus size={14} /> Add Section
                      </button>
                    </div>
                  </React.Fragment>
                ))
              )}
            </div>
          )}
        </div>

        {/* Sidebar Editors (Right side) */}
        {(editingSection || (editingItemSectionId !== null && editingItemIndex !== null)) && activeTab === "itinerary" && (
          <div className="no-print" style={{ width: 420, borderLeft: "1px solid #E5E7EB", background: "#fff", display: "flex", flexDirection: "column", overflowY: "auto", padding: 24, flexShrink: 0 }}>
            {/* Keyed so switching between a section and an item (or two items) mounts fresh fields */}
            {editingSection
              ? <React.Fragment key={`sec-${editingSection.id}`}>{renderSectionEditorContent()}</React.Fragment>
              : <React.Fragment key={`item-${editingItemSectionId}-${editingItemIndex}`}>{renderItemEditorContent()}</React.Fragment>}
          </div>
        )}

      </div>

      {/* Settings Modal */}
      {isSettingsModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 12, width: 520, overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F3F4F6" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Settings size={20} style={{ color: "#2563EB" }} />
                <span style={{ fontWeight: 700, color: "#111827", fontSize: "1.05rem" }}>Itinerary Settings</span>
              </div>
              <button onClick={() => setIsSettingsModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, maxHeight: "75vh", overflowY: "auto" }}>
              <div>
                <label style={fieldLabelStyle}>Itinerary Title</label>
                <input 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  style={sidebarInputStyle} 
                />
              </div>

              <div>
                <label style={fieldLabelStyle}>Status</label>
                <select 
                  value={itineraryStatus} 
                  onChange={e => setItineraryStatus(e.target.value)}
                  style={sidebarInputStyle}
                >
                  <option value="Draft">Draft</option>
                  <option value="Shared">Shared</option>
                  <option value="Confirmed">Confirmed</option>
                </select>
              </div>

              <div style={twoColGridStyle}>
                <div>
                  <label style={fieldLabelStyle}>Client / Prospect Name</label>
                  <input 
                    value={customerName} 
                    onChange={e => setCustomerName(e.target.value)} 
                    placeholder="e.g. Jane Doe"
                    style={sidebarInputStyle} 
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Client Email</label>
                  <input 
                    value={customerEmail} 
                    onChange={e => setCustomerEmail(e.target.value)} 
                    placeholder="jane@example.com"
                    style={sidebarInputStyle} 
                  />
                </div>
              </div>

              <div style={twoColGridStyle}>
                <div>
                  <label style={fieldLabelStyle}>Currency</label>
                  <select 
                    value={currency} 
                    onChange={e => setCurrency(e.target.value)}
                    style={sidebarInputStyle}
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="CAD">CAD ($)</option>
                    <option value="AUD">AUD ($)</option>
                  </select>
                </div>
                <div>
                  <label style={fieldLabelStyle}>Connected Trip</label>
                  <select 
                    value={connectedTripId} 
                    onChange={e => setConnectedTripId(e.target.value)}
                    style={sidebarInputStyle}
                  >
                    <option value="">None (Standalone)</option>
                    {availableTrips.map(t => (
                      <option key={t.id} value={t.id}>{t.title || t.destination}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", padding: "16px 24px", background: "#F9FAFB", borderTop: "1px solid #F3F4F6" }}>
              <button 
                onClick={() => setIsSettingsModalOpen(false)} 
                style={{ height: 40, padding: "0 18px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontWeight: 600, fontSize: "0.85rem", color: "#6B7280", cursor: "pointer" }}
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveSettings} 
                style={{ height: 40, padding: "0 22px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {isShareModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 12, width: 520, overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F3F4F6" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Share2 size={20} style={{ color: "#2563EB" }} />
                <span style={{ fontWeight: 700, color: "#111827", fontSize: "1.05rem" }}>Share itinerary</span>
              </div>
              <button onClick={() => setIsShareModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Share as a link */}
              <div>
                <label style={{ display: "block", fontSize: "0.86rem", fontWeight: 600, color: "#374151", marginBottom: 8 }}>
                  Share as a link
                </label>
                <input 
                  readOnly 
                  value={shareUrl} 
                  style={{ ...sidebarInputStyle, width: "100%", background: "#F9FAFB", color: "#2563EB", fontWeight: 500, marginBottom: 8 }} 
                />
                <button 
                  onClick={handleCopyShareLink} 
                  style={{ width: "100%", height: 42, background: copiedLink ? "#16A34A" : "#1E293B", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.88rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "background 0.15s" }}
                >
                  {copiedLink ? <Check size={16} /> : <Copy size={16} />}
                  {copiedLink ? "Copied to Clipboard!" : "Copy to Clipboard"}
                </button>
              </div>

              {/* Download as brochure */}
              <div style={{ borderTop: "1px solid #F3F4F6", paddingTop: 18 }}>
                <label style={{ display: "block", fontSize: "0.86rem", fontWeight: 600, color: "#374151", marginBottom: 12 }}>
                  Download as brochure
                </label>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 14 }}>
                  {/* Option 1: Full version */}
                  <label 
                    onClick={() => setBrochureVersion("full")}
                    style={{ 
                      display: "flex", 
                      alignItems: "flex-start", 
                      gap: 12, 
                      padding: "10px 14px", 
                      borderRadius: 8, 
                      border: brochureVersion === "full" ? "1.5px solid #2563EB" : "1px solid #E5E7EB", 
                      background: brochureVersion === "full" ? "#EFF6FF" : "#FFFFFF", 
                      cursor: "pointer",
                      transition: "all 0.15s"
                    }}
                  >
                    <input 
                      type="radio" 
                      name="brochureVersion" 
                      checked={brochureVersion === "full"} 
                      onChange={() => setBrochureVersion("full")} 
                      style={{ marginTop: 3, cursor: "pointer", accentColor: "#2563EB" }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.90rem", color: "#111827" }}>Full version</div>
                      <div style={{ fontSize: "0.80rem", color: "#6B7280", marginTop: 2 }}>
                        Detailed view with highlight images and map
                      </div>
                    </div>
                  </label>

                  {/* Option 2: Compact version */}
                  <label 
                    onClick={() => setBrochureVersion("compact")}
                    style={{ 
                      display: "flex", 
                      alignItems: "flex-start", 
                      gap: 12, 
                      padding: "10px 14px", 
                      borderRadius: 8, 
                      border: brochureVersion === "compact" ? "1.5px solid #2563EB" : "1px solid #E5E7EB", 
                      background: brochureVersion === "compact" ? "#EFF6FF" : "#FFFFFF", 
                      cursor: "pointer",
                      transition: "all 0.15s"
                    }}
                  >
                    <input 
                      type="radio" 
                      name="brochureVersion" 
                      checked={brochureVersion === "compact"} 
                      onChange={() => setBrochureVersion("compact")} 
                      style={{ marginTop: 3, cursor: "pointer", accentColor: "#2563EB" }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.90rem", color: "#111827" }}>Compact version</div>
                      <div style={{ fontSize: "0.80rem", color: "#6B7280", marginTop: 2 }}>
                        Concise view of activity titles, times and locations
                      </div>
                    </div>
                  </label>
                </div>

                {/* Download brochure button */}
                <button 
                  onClick={() => handleDownloadBrochure(brochureVersion)} 
                  disabled={isGeneratingPdf}
                  style={{ 
                    width: "100%", 
                    height: 44, 
                    border: "1.5px solid #D1D5DB", 
                    borderRadius: 8, 
                    background: "#FFFFFF", 
                    color: "#1F2937", 
                    fontWeight: 700, 
                    fontSize: "0.88rem", 
                    cursor: isGeneratingPdf ? "wait" : "pointer", 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center", 
                    gap: 8,
                    boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                    transition: "all 0.15s"
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                  onMouseLeave={e => e.currentTarget.style.background = "#FFFFFF"}
                >
                  <FileText size={17} style={{ color: "#4B5563" }} />
                  {isGeneratingPdf ? "Preparing brochure..." : "Download brochure"}
                </button>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, fontSize: "0.78rem", color: "#6B7280" }}>
                  <span>Want to share with other companies on WeTravel?</span>
                  <span 
                    onClick={() => handleCopyShareLink()} 
                    style={{ color: "#2563EB", fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}
                  >
                    Click Here
                  </span>
                </div>
              </div>

              {/* Quick Actions & Email */}
              <div style={{ borderTop: "1px solid #F3F4F6", paddingTop: 16 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <label style={{ fontSize: "0.84rem", fontWeight: 600, color: "#374151" }}>Send via Email to Client</label>
                  <button 
                    onClick={() => window.open(shareUrl, "_blank")}
                    style={{ background: "transparent", border: "none", color: "#2563EB", fontWeight: 600, fontSize: "0.78rem", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    <ExternalLink size={13} /> Open Preview
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input 
                    value={customerEmail} 
                    onChange={e => setCustomerEmail(e.target.value)} 
                    placeholder="client@example.com"
                    style={{ ...sidebarInputStyle, flex: 1 }} 
                  />
                  <a 
                    href={`mailto:${customerEmail}?subject=${encodeURIComponent("Itinerary: " + title)}&body=${encodeURIComponent("Here is your custom itinerary: " + shareUrl)}`}
                    style={{ height: 42, padding: "0 16px", background: "#10B981", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.84rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}
                  >
                    <Send size={14} /> Send
                  </a>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", padding: "14px 24px", background: "#F9FAFB", borderTop: "1px solid #F3F4F6" }}>
              <button onClick={() => setIsShareModalOpen(false)} style={{ height: 38, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontWeight: 600, fontSize: "0.85rem", color: "#6B7280", cursor: "pointer" }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {isFeedbackModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 12, width: 560, overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F3F4F6" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MessageSquare size={20} style={{ color: "#F97316" }} />
                <span style={{ fontWeight: 700, color: "#111827", fontSize: "1.05rem" }}>Feedback & Notes</span>
              </div>
              <button onClick={() => setIsFeedbackModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18, maxHeight: "70vh", overflowY: "auto" }}>
              {/* Feedback list */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {feedbackList.map(item => (
                  <div key={item.id} style={{ padding: 14, background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "#111827" }}>{item.author}</span>
                        <span style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: 10, background: item.role === "Architect" ? "#E0F2FE" : "#FEF3C7", color: item.role === "Architect" ? "#2563EB" : "#D97706", fontWeight: 700 }}>
                          {item.role}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>{/^\d{4}-\d{2}-\d{2}/.test(String(item.date || "")) ? formatDateTime(item.date) : item.date}</span>
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "#374151", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {item.text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add feedback form */}
              <div style={{ borderTop: "1px solid #E5E7EB", paddingTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <label style={fieldLabelStyle}>Add New Comment / Feedback Note</label>
                  <select 
                    value={newFeedbackRole} 
                    onChange={e => setNewFeedbackRole(e.target.value)}
                    style={{ height: 30, padding: "0 8px", fontSize: "0.78rem", borderRadius: 6, border: "1px solid #E5E7EB" }}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Architect">Architect</option>
                    <option value="Client">Client</option>
                  </select>
                </div>
                <textarea 
                  value={newFeedbackText} 
                  onChange={e => setNewFeedbackText(e.target.value)} 
                  placeholder="Type feedback, suggestions, or itinerary revisions..." 
                  style={{ ...sidebarInputStyle, height: 90, padding: 10, resize: "vertical" }}
                />
                <button 
                  onClick={handleAddFeedback}
                  disabled={!newFeedbackText.trim()}
                  style={{ marginTop: 10, width: "100%", height: 38, background: "#F97316", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: newFeedbackText.trim() ? "pointer" : "not-allowed", opacity: newFeedbackText.trim() ? 1 : 0.6 }}
                >
                  Submit Feedback Note
                </button>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", padding: "16px 24px", background: "#F9FAFB", borderTop: "1px solid #F3F4F6" }}>
              <button onClick={() => setIsFeedbackModalOpen(false)} style={{ height: 38, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontWeight: 600, fontSize: "0.85rem", color: "#6B7280", cursor: "pointer" }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {isBookingModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 12, width: 560, overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F3F4F6" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MousePointer size={20} style={{ color: "#2563EB" }} />
                <span style={{ fontWeight: 700, color: "#111827", fontSize: "1.05rem" }}>Convert or connect to a trip</span>
              </div>
              <button onClick={() => setIsBookingModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ padding: 16, background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, color: "#1E40AF", fontSize: "0.85rem", lineHeight: 1.5 }}>
                Connect this itinerary to one of your active travel packages to allow clients to view pricing, select departure dates, and book instantly.
              </div>

              <div>
                <label style={fieldLabelStyle}>Select Available Trip Package</label>
                <select 
                  value={connectedTripId}
                  onChange={e => setConnectedTripId(e.target.value)}
                  style={{ ...sidebarInputStyle, height: 44 }}
                >
                  <option value="">-- Choose Active Trip --</option>
                  {availableTrips.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.title || t.destination} ({t.currency || "€"}{t.price || t.starting_price || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ padding: 16, border: "1px dashed #93C5FD", borderRadius: 8, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: "#111827", fontSize: "0.9rem" }}>Or turn this itinerary into a new trip</div>
                    <div style={{ fontSize: "0.8rem", color: "#6B7280", lineHeight: 1.45 }}>
                      Creates a draft trip with this itinerary's title, texts, days, photos (linked to their day), inclusions, highlights, hotels and prices, links it here and opens it to finish it. It stays a draft until you publish it.
                    </div>
                  </div>
                  <button
                    onClick={handleConvertToTrip}
                    disabled={isConvertingToTrip}
                    style={{ flexShrink: 0, height: 38, padding: "0 16px", borderRadius: 8, background: isConvertingToTrip ? "#93C5FD" : "#111827", color: "#fff", border: "none", fontWeight: 600, fontSize: "0.8rem", cursor: isConvertingToTrip ? "wait" : "pointer" }}
                  >
                    {isConvertingToTrip ? "Creating…" : "Create trip →"}
                  </button>
                </div>
                <div role="radiogroup" aria-label="Type of the new trip" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  {[
                    { value: "oneTime", label: "Open trip (dates to be added)" },
                    { value: "catalogue", label: "Catalogue (no dates)" },
                  ].map(opt => (
                    <label key={opt.value} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.82rem", color: "#374151", cursor: "pointer" }}>
                      <input
                        type="radio"
                        name="convert-trip-type"
                        value={opt.value}
                        checked={convertTripType === opt.value}
                        onChange={() => setConvertTripType(opt.value)}
                        disabled={isConvertingToTrip}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              {connectedTripId && (
                <div style={{ padding: 16, background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 700, color: "#111827", fontSize: "0.9rem" }}>Trip Selected</div>
                    <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>ID: {connectedTripId}</div>
                  </div>
                  <a 
                    href={`/manage-trip/${connectedTripId}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ padding: "8px 14px", background: "#2563EB", color: "#fff", borderRadius: 6, fontSize: "0.8rem", fontWeight: 600, textDecoration: "none" }}
                  >
                    Open Manage Trip →
                  </a>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", padding: "16px 24px", background: "#F9FAFB", borderTop: "1px solid #F3F4F6" }}>
              <button onClick={() => setIsBookingModalOpen(false)} style={{ height: 38, padding: "0 18px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontWeight: 600, fontSize: "0.85rem", color: "#6B7280", cursor: "pointer" }}>
                Close
              </button>
              <button
                onClick={() => {
                  handleSaveSettings()
                  // Record on the connected trip which itinerary it comes from
                  // (shown in the trip wizard as "Created from itinerary: …").
                  if (connectedTripId) {
                    useTripsStore.getState().linkTripToItinerary(connectedTripId, { id: itinerary.id, name: title })
                      .then(ok => { if (!ok) showToast("Itinerary saved, but the trip could not be updated with the link.") })
                  }
                  setIsBookingModalOpen(false)
                }}
                style={{ height: 38, padding: "0 22px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}
              >
                Connect & Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            style={{
              position: "fixed", bottom: 24, right: 24, zIndex: 3000,
              background: "#1E293B", color: "#fff", padding: "12px 20px", borderRadius: 8,
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)", fontSize: "0.85rem", fontWeight: 600,
              display: "flex", alignItems: "center", gap: 8
            }}
          >
            <CheckCircle size={18} style={{ color: "#22C55E" }} />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Section Modal Overlay */}
      {isAddSectionModalOpen && (
        <div 
          onClick={() => {
            setIsAddSectionModalOpen(false)
            setInsertAfterIndex(null)
          }}
          style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}
        >
          <div 
            onClick={e => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 14, width: 580, maxWidth: "95vw", maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", borderBottom: "1px solid #F3F4F6" }}>
              <div>
                <span style={{ fontWeight: 700, color: "#111827", fontSize: "1.05rem" }}>Add section</span>
                {insertAfterIndex !== null && sections[insertAfterIndex] && (
                  <span style={{ display: "block", fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
                    Inserting below: <strong style={{ color: "#2563EB" }}>{sections[insertAfterIndex].title}</strong>
                  </span>
                )}
              </div>
              <button 
                onClick={() => {
                  setIsAddSectionModalOpen(false)
                  setInsertAfterIndex(null)
                }} 
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}
              >
                <X size={20} />
              </button>
            </div>
            
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, overflowY: "auto", flex: 1 }}>
              <div style={{ position: "relative" }}>
                <Search size={18} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#64748B" }} />
                <input 
                  value={librarySearch}
                  onChange={e => setLibrarySearch(e.target.value)}
                  style={{ ...sidebarInputStyle, paddingLeft: 42, paddingRight: librarySearch ? 36 : 14 }} 
                  placeholder="Search library blocks or sections..." 
                />
                {librarySearch && (
                  <button onClick={() => setLibrarySearch("")} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                    <X size={16} />
                  </button>
                )}
              </div>
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 4 }}>
                {/* Content section card */}
                <div 
                  onClick={() => addSection("content")}
                  style={{ padding: 16, border: "1.5px solid #E5E7EB", borderRadius: 12, cursor: "pointer", transition: "all 0.2s", background: "#fff" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F0FDFA" }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.background = "#fff" }}
                >
                  <FileText size={26} style={{ marginBottom: 8, color: "#2563EB" }} />
                  <h4 style={{ margin: "0 0 4px", color: "#111827", fontWeight: 700, fontSize: "0.92rem" }}>Blank Content Section</h4>
                  <p style={{ margin: 0, fontSize: "0.76rem", color: "#6B7280", lineHeight: 1.4 }}>
                    Start with an empty section to add custom activities and text.
                  </p>
                </div>

                {/* Map section card */}
                <div 
                  onClick={() => addSection("map")}
                  style={{ padding: 16, border: "1.5px solid #E5E7EB", borderRadius: 12, cursor: "pointer", transition: "all 0.2s", background: "#fff" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F0FDFA" }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.background = "#fff" }}
                >
                  <MapIcon size={26} style={{ marginBottom: 8, color: "#2563EB" }} />
                  <h4 style={{ margin: "0 0 4px", color: "#111827", fontWeight: 700, fontSize: "0.92rem" }}>Interactive Map</h4>
                  <p style={{ margin: 0, fontSize: "0.76rem", color: "#6B7280", lineHeight: 1.4 }}>
                    Add locations and routes for an interactive itinerary map.
                  </p>
                </div>
              </div>

              {/* Reusable Library Blocks */}
              <div style={{ borderTop: "1px solid #E5E7EB", paddingTop: 16, marginTop: 4 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    <Library size={14} style={INLINE_ICON} />Reusable Library Blocks
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>
                    {filteredLibraryBlocks.length} block{filteredLibraryBlocks.length === 1 ? "" : "s"} available
                  </span>
                </div>

                {loadingLibrary ? (
                  <div style={{ padding: "24px 0", textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>
                    Loading library blocks...
                  </div>
                ) : filteredLibraryBlocks.length === 0 ? (
                  <div style={{ padding: "20px 16px", textAlign: "center", background: "#F9FAFB", borderRadius: 8, border: "1px dashed #E5E7EB" }}>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>
                      {librarySearch ? `No library blocks matching "${librarySearch}"` : "No blocks in your Library yet."}
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: "0.75rem", color: "#9CA3AF" }}>
                      Create blocks in <strong>Itinerary → Library</strong> or click the <strong>Bookmark</strong> icon on any section to save it.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {filteredLibraryBlocks.map(block => {
                      let blockItemCount = 0
                      let blockImage = null
                      try {
                        if (block.content) {
                          const p = typeof block.content === "string" ? JSON.parse(block.content) : block.content
                          if (Array.isArray(p.items)) blockItemCount = p.items.length
                          if (p.image) blockImage = p.image
                          else if (p.items?.[0]?.images?.[0]) blockImage = p.items[0].images[0]
                        }
                      } catch {}
                      const displayImg = blockImage || ARCHITECTURAL_IMAGE_PALETTE[0]

                      return (
                        <div
                          key={block.id}
                          onClick={() => insertLibraryBlock(block)}
                          style={{
                            padding: "10px 14px",
                            border: "1.5px solid #E5E7EB",
                            borderRadius: 10,
                            cursor: "pointer",
                            background: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 14,
                            transition: "all 0.15s"
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.borderColor = "#2563EB"
                            e.currentTarget.style.background = "#F8FAFC"
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.borderColor = "#E5E7EB"
                            e.currentTarget.style.background = "#fff"
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                            <img
                              src={displayImg}
                              alt=""
                              style={{ width: 56, height: 42, borderRadius: 6, objectFit: "cover", flexShrink: 0, border: "1px solid #E2E8F0" }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <h5 style={{ margin: 0, fontSize: "0.88rem", fontWeight: 600, color: "#1E293B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {block.name}
                              </h5>
                              <span style={{ fontSize: "0.75rem", color: "#64748B" }}>
                                {block.block_type || "Custom"} • {blockItemCount} item{blockItemCount === 1 ? "" : "s"}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); insertLibraryBlock(block) }}
                            style={{
                              padding: "6px 14px",
                              borderRadius: 6,
                              background: "#EFF6FF",
                              color: "#2563EB",
                              border: "1px solid #BFDBFE",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              flexShrink: 0
                            }}
                          >
                            + Insert Block
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Item Modal Overlay */}
      {isAddItemModalOpen && (() => {
        // "Search library items" (client 2.3): filters the item types and lists
        // matching items saved in the Library, which can be inserted directly.
        const q = itemSearch.trim().toLowerCase()
        const typeMatches = (rt) => !q || rt.label.toLowerCase().includes(q) || rt.type.toLowerCase().includes(q)
        const row1 = ROW1_TYPES.filter(typeMatches)
        const row2 = ROW2_TYPES.filter(typeMatches)
        const libraryHits = []
        if (q) {
          for (const block of libraryBlocks) {
            const data = parseBlockContent(block)
            const items = Array.isArray(data.items) ? data.items : []
            const blockHit = (block.name || "").toLowerCase().includes(q) || (block.block_type || "").toLowerCase().includes(q)
            items.forEach(it => {
              const hay = `${it.title || ""} ${it.description || ""} ${it.type || ""} ${it.address || ""}`.toLowerCase()
              if (blockHit || hay.includes(q)) libraryHits.push({ block, item: it })
            })
          }
        }
        const renderTypeButton = (rt) => {
          const Icon = rt.icon
          return (
            <button
              key={rt.type}
              onClick={() => { handleSelectItemType(rt.type); setItemSearch("") }}
              style={{
                height: 90, border: "none", borderRadius: 8, background: "transparent",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                gap: 10, cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#F1F5F9"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              {rt.type === "text" ? (
                <span style={{ fontSize: "1.4rem", fontWeight: 500, color: "#475569", lineHeight: 1 }}>Aa</span>
              ) : (
                <Icon size={24} strokeWidth={1.5} style={{ color: "#475569" }} />
              )}
              <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "#334155" }}>{rt.label}</span>
            </button>
          )
        }
        return (
        <div onClick={() => { setIsAddItemModalOpen(false); setItemSearch("") }} style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width: 720, maxWidth: "95vw", maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px 10px", borderBottom: "none" }}>
              <span style={{ fontWeight: 600, color: "#1E293B", fontSize: "1.1rem" }}>Add item</span>
              <button onClick={() => { setIsAddItemModalOpen(false); setItemSearch("") }} aria-label="Close" style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B" }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: "0 24px 24px", display: "flex", flexDirection: "column", gap: 16, overflowY: "auto" }}>
              {/* Search Bar */}
              <div style={{ position: "relative", marginBottom: 8 }}>
                <Search size={18} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#64748B" }} />
                <input
                  autoFocus
                  value={itemSearch}
                  onChange={e => setItemSearch(e.target.value)}
                  placeholder="Search item types and library items"
                  aria-label="Search library items"
                  data-testid="add-item-search"
                  style={{
                    width: "100%", height: 42, paddingLeft: 42, paddingRight: itemSearch ? 36 : 14,
                    border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "inherit",
                    fontSize: "0.9rem", outline: "none", boxSizing: "border-box", color: "#1E293B"
                  }}
                />
                {itemSearch && (
                  <button onClick={() => setItemSearch("")} aria-label="Clear search" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Grid categories */}
              {row1.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }}>
                  {row1.map(renderTypeButton)}
                </div>
              )}
              {row2.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }}>
                  {row2.map(renderTypeButton)}
                </div>
              )}

              {q && (
                <div style={{ borderTop: "1px solid #E5E7EB", paddingTop: 14 }} data-testid="add-item-library-results">
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 10 }}>
                    <Library size={13} style={INLINE_ICON} />From your library {loadingLibrary ? "· loading…" : `(${libraryHits.length})`}
                  </div>
                  {!loadingLibrary && libraryHits.length === 0 && (
                    <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>No library items match "{itemSearch}".</div>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {libraryHits.slice(0, 30).map(({ block, item: libItem }, i) => (
                      <div key={`${block.id}-${libItem.id || i}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 8 }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: "0.86rem", color: "#1E293B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            <ItineraryIcon name={libItem.icon || libItem.type} size={14} style={{ verticalAlign: "-2px", marginRight: 6, color: "#475569" }} />{libItem.title || libItem.type}
                          </div>
                          <div style={{ fontSize: "0.74rem", color: "#64748B" }}>{libItem.type} · in "{block.name}"</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => insertLibraryItems(block, libItem.id || null)}
                          style={{ padding: "6px 12px", borderRadius: 6, background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", flexShrink: 0 }}
                        >
                          + Insert
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        )
      })()}

      {/* Flight Search and Add Modal (Servivuelo API Integration) */}
      {isFlightSearchModalOpen && (
        <div 
          onClick={() => setIsFlightSearchModalOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 2100, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.65)", backdropFilter: "blur(4px)" }}
        >
          <div 
            onClick={e => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 14, width: 780, maxWidth: "96vw", maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.28)" }}
          >
            {/* Modal Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F1F5F9", background: "#F8FAFC" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem" }}>
                  <Plane size={22} />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: "1.08rem", fontWeight: 700, color: "#0F172A" }}>Search and Add Flight</h3>
                    <span style={{ fontSize: "0.68rem", fontWeight: 700, background: "#DBEAFE", color: "#1D4ED8", padding: "2px 8px", borderRadius: 12, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                      Servivuelo API
                    </span>
                  </div>
                  <p style={{ margin: "2px 0 0 0", fontSize: "0.78rem", color: "#64748B" }}>
                    Search real-time airline schedules, live routes & GDS flight availability
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsFlightSearchModalOpen(false)} 
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF", padding: 6, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center" }}
                onMouseEnter={e => e.currentTarget.style.color = "#374151"}
                onMouseLeave={e => e.currentTarget.style.color = "#9CA3AF"}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Navigation Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #E2E8F0", background: "#fff", padding: "0 24px" }}>
              <button
                type="button"
                onClick={() => setFlightModalTab("live")}
                style={{
                  padding: "12px 18px",
                  border: "none",
                  borderBottom: flightModalTab === "live" ? "2.5px solid #2563EB" : "2.5px solid transparent",
                  background: "transparent",
                  fontWeight: flightModalTab === "live" ? 700 : 500,
                  color: flightModalTab === "live" ? "#2563EB" : "#64748B",
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "all 0.15s"
                }}
              >
                <Zap size={15} />
                <span>Live Flight Search (Servivuelo)</span>
                {servivueloResults.length > 0 && (
                  <span style={{ fontSize: "0.72rem", background: "#DCFCE7", color: "#15803D", padding: "1px 6px", borderRadius: 10, fontWeight: 700 }}>
                    {servivueloResults.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setFlightModalTab("presets")}
                style={{
                  padding: "12px 18px",
                  border: "none",
                  borderBottom: flightModalTab === "presets" ? "2.5px solid #2563EB" : "2.5px solid transparent",
                  background: "transparent",
                  fontWeight: flightModalTab === "presets" ? 700 : 500,
                  color: flightModalTab === "presets" ? "#2563EB" : "#64748B",
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "all 0.15s"
                }}
              >
                <Star size={15} />
                <span>Popular Route Presets ({POPULAR_FLIGHT_ROUTES.length})</span>
              </button>
            </div>

            {/* Tab 1: Live Servivuelo Search */}
            {flightModalTab === "live" && (
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
                {/* Search Bar / Form */}
                <div style={{ padding: "18px 24px 14px", background: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                  <form onSubmit={e => { e.preventDefault(); handleSearchServivuelo(); }} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr 1.1fr auto", gap: 10, alignItems: "flex-end" }}>
                      {/* Origin */}
                      <div>
                        <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#475569", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                          Origin (IATA)
                        </label>
                        <input
                          type="text"
                          list="originAirportsList"
                          value={flightOrigin}
                          onChange={e => setFlightOrigin(e.target.value.toUpperCase())}
                          placeholder="e.g. MAD, JFK"
                          maxLength={3}
                          style={{
                            width: "100%",
                            height: 38,
                            padding: "0 10px",
                            border: "1.5px solid #CBD5E1",
                            borderRadius: 6,
                            fontSize: "0.88rem",
                            fontWeight: 600,
                            boxSizing: "border-box",
                            textTransform: "uppercase"
                          }}
                        />
                        <datalist id="originAirportsList">
                          {AIRPORTS_DATABASE.map(a => (
                            <option key={a.code} value={a.code}>{a.name} ({a.city}, {a.country})</option>
                          ))}
                        </datalist>
                      </div>

                      {/* Swap button */}
                      <button
                        type="button"
                        onClick={() => {
                          const tmp = flightOrigin;
                          setFlightOrigin(flightDestination);
                          setFlightDestination(tmp);
                        }}
                        title="Swap Origin and Destination"
                        style={{
                          height: 38,
                          width: 38,
                          borderRadius: 6,
                          border: "1px solid #CBD5E1",
                          background: "#fff",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#64748B",
                          transition: "all 0.15s"
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.color = "#2563EB"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "#CBD5E1"; e.currentTarget.style.color = "#64748B"; }}
                      >
                        <ArrowLeftRight size={16} />
                      </button>

                      {/* Destination */}
                      <div>
                        <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#475569", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                          Destination (IATA)
                        </label>
                        <input
                          type="text"
                          list="destAirportsList"
                          value={flightDestination}
                          onChange={e => setFlightDestination(e.target.value.toUpperCase())}
                          placeholder="e.g. BCN, CDG"
                          maxLength={3}
                          style={{
                            width: "100%",
                            height: 38,
                            padding: "0 10px",
                            border: "1.5px solid #CBD5E1",
                            borderRadius: 6,
                            fontSize: "0.88rem",
                            fontWeight: 600,
                            boxSizing: "border-box",
                            textTransform: "uppercase"
                          }}
                        />
                        <datalist id="destAirportsList">
                          {AIRPORTS_DATABASE.map(a => (
                            <option key={a.code} value={a.code}>{a.name} ({a.city}, {a.country})</option>
                          ))}
                        </datalist>
                      </div>

                      {/* Date */}
                      <div>
                        <label style={{ display: "block", fontSize: "0.74rem", fontWeight: 700, color: "#475569", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                          Departure Date
                        </label>
                        <DateInput
                          value={flightDate}
                          min={todayISO()}
                          onChange={e => setFlightDate(e.target.value)}
                          style={{
                            width: "100%",
                            height: 38,
                            padding: "0 8px",
                            border: "1.5px solid #CBD5E1",
                            borderRadius: 6,
                            fontSize: "0.85rem",
                            boxSizing: "border-box"
                          }}
                        />
                      </div>

                      {/* Submit Search */}
                      <button
                        type="submit"
                        disabled={isSearchingServivuelo}
                        style={{
                          height: 38,
                          padding: "0 18px",
                          background: isSearchingServivuelo ? "#94A3B8" : "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
                          color: "#fff",
                          border: "none",
                          borderRadius: 6,
                          fontWeight: 600,
                          fontSize: "0.88rem",
                          cursor: isSearchingServivuelo ? "not-allowed" : "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          boxShadow: "0 2px 4px rgba(37,99,235,0.2)",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {isSearchingServivuelo ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Searching...
                          </>
                        ) : (
                          <>
                            <Search size={16} />
                            Search Flights
                          </>
                        )}
                      </button>
                    </div>

                    {/* Quick Suggestions & Options */}
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, paddingTop: 4 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span style={{ fontSize: "0.74rem", color: "#64748B", fontWeight: 600 }}>Quick routes:</span>
                        {[
                          { orig: "MAD", dest: "BCN", label: "Madrid → Barcelona" },
                          { orig: "MAD", dest: "CDG", label: "Madrid → Paris" },
                          { orig: "BCN", dest: "LHR", label: "Barcelona → London" },
                          { orig: "CDG", dest: "JFK", label: "Paris → New York" },
                          { orig: "FRA", dest: "MAD", label: "Frankfurt → Madrid" },
                        ].map(qr => (
                          <button
                            key={qr.label}
                            type="button"
                            onClick={() => {
                              setFlightOrigin(qr.orig);
                              setFlightDestination(qr.dest);
                              handleSearchServivuelo(qr.orig, qr.dest);
                            }}
                            style={{
                              padding: "3px 8px",
                              fontSize: "0.72rem",
                              background: (flightOrigin === qr.orig && flightDestination === qr.dest) ? "#DBEAFE" : "#fff",
                              border: "1px solid #CBD5E1",
                              color: (flightOrigin === qr.orig && flightDestination === qr.dest) ? "#1D4ED8" : "#334155",
                              borderRadius: 4,
                              cursor: "pointer",
                              fontWeight: 500,
                              transition: "all 0.12s"
                            }}
                            onMouseEnter={e => e.currentTarget.style.borderColor = "#2563EB"}
                            onMouseLeave={e => e.currentTarget.style.borderColor = "#CBD5E1"}
                          >
                            {qr.orig} <ArrowRight size={11} style={{ verticalAlign: "-1px" }} /> {qr.dest}
                          </button>
                        ))}
                      </div>

                      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", color: "#475569", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={flightDirectOnly}
                          onChange={e => setFlightDirectOnly(e.target.checked)}
                          style={{ cursor: "pointer" }}
                        />
                        Direct flights only
                      </label>
                    </div>
                  </form>
                </div>

                {/* Live Flight Results Display */}
                <div style={{ flex: 1, padding: "18px 24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
                  {isSearchingServivuelo ? (
                    <div style={{ padding: "48px 16px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
                      <div style={{ width: 50, height: 50, borderRadius: "50%", background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Loader2 size={28} className="animate-spin" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "1rem", color: "#0F172A" }}>Connecting to Servivuelo API...</div>
                        <div style={{ fontSize: "0.82rem", color: "#64748B", marginTop: 4 }}>
                          Fetching real-time flights & availability between {flightOrigin} and {flightDestination}
                        </div>
                      </div>
                    </div>
                  ) : hasSearchedServivuelo ? (
                    <>
                      {servivueloResults.length > 0 ? (
                        <>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                              Available Servivuelo Live Flights ({servivueloResults.length} found)
                            </div>
                            <span style={{ fontSize: "0.75rem", color: "#059669", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                              <CheckCircle2 size={13} /> Live Inventory
                            </span>
                          </div>

                          {servivueloResults.map((flight, idx) => {
                            const depParsed = parseFlightDateTime(flight.departure_time, flightDate)
                            const arrParsed = parseFlightDateTime(flight.arrival_time, flightDate)
                            const depTime = depParsed.displayTime
                            const arrTime = arrParsed.displayTime
                            const airlineName = getAirlineName(flight.airline)
                            const price = flight.total_price || flight.price_per_passenger || null
                            const stopsLabel = flight.stops === 0 ? "Direct" : `${flight.stops} stop(s)`

                            return (
                              <div
                                key={flight.offer_id || idx}
                                onClick={() => handleSelectFlight(flight)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  padding: "14px 18px",
                                  border: "1.5px solid #E2E8F0",
                                  borderRadius: 10,
                                  background: "#fff",
                                  cursor: "pointer",
                                  transition: "all 0.15s",
                                  gap: 16
                                }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F8FAFC"; e.currentTarget.style.transform = "translateY(-1px)"; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.background = "#fff"; e.currentTarget.style.transform = "none"; }}
                              >
                                {/* Left: Airline info */}
                                <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 170 }}>
                                  <div style={{ width: 40, height: 40, borderRadius: 8, background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.1rem" }}>
                                    <Plane size={19} />
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 700, color: "#0F172A", fontSize: "0.92rem" }}>
                                      {airlineName || flight.airline || "Commercial Airline"}
                                    </div>
                                    <div style={{ fontSize: "0.76rem", color: "#64748B", fontWeight: 600, marginTop: 2 }}>
                                      {flight.flight_number || "Scheduled"}
                                    </div>
                                    <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
                                      <span style={{ fontSize: "0.68rem", background: "#F1F5F9", color: "#475569", padding: "1px 5px", borderRadius: 3 }}>
                                        {flight.cabin_class || "Economy"}
                                      </span>
                                      {flight.baggage_included && (
                                        <span style={{ fontSize: "0.68rem", background: "#EFF6FF", color: "#1D4ED8", padding: "1px 5px", borderRadius: 3 }}>
                                          {flight.baggage_included}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Center: Route & Times */}
                                <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 20 }}>
                                  <div style={{ textAlign: "right" }}>
                                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0F172A" }}>{depTime}</div>
                                    <div style={{ fontSize: "0.76rem", color: "#475569", fontWeight: 600 }}>{flight.origin || flightOrigin}</div>
                                  </div>

                                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 90 }}>
                                    <span style={{ fontSize: "0.72rem", color: "#64748B", fontWeight: 500 }}>
                                      {flight.duration || ""}
                                    </span>
                                    <div style={{ width: "100%", height: 2, background: "#CBD5E1", position: "relative", margin: "4px 0" }}>
                                      <div style={{ position: "absolute", right: -2, top: -4, width: 0, height: 0, borderTop: "4px solid transparent", borderBottom: "4px solid transparent", borderLeft: "5px solid #64748B" }} />
                                    </div>
                                    <span style={{ fontSize: "0.68rem", fontWeight: 600, color: flight.stops === 0 ? "#059669" : "#D97706" }}>
                                      {stopsLabel}
                                    </span>
                                  </div>

                                  <div style={{ textAlign: "left" }}>
                                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0F172A" }}>{arrTime}</div>
                                    <div style={{ fontSize: "0.76rem", color: "#475569", fontWeight: 600 }}>{flight.destination || flightDestination}</div>
                                  </div>
                                </div>

                                {/* Right: Price & Select */}
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                                  {price ? (
                                    <div style={{ fontSize: "1.08rem", fontWeight: 800, color: "#059669" }}>
                                      €{Number(price).toFixed(2)}
                                    </div>
                                  ) : null}
                                  {flight.available_seats !== undefined && flight.available_seats !== null && (
                                    <span style={{ fontSize: "0.7rem", color: "#64748B" }}>
                                      {flight.available_seats} seats left
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    style={{
                                      padding: "6px 14px",
                                      background: "#2563EB",
                                      color: "#fff",
                                      border: "none",
                                      borderRadius: 6,
                                      fontSize: "0.82rem",
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 4
                                    }}
                                  >
                                    Select Flight
                                  </button>
                                </div>
                              </div>
                            )
                          })}
                        </>
                      ) : servivueloAlternatives.length > 0 ? (
                        <>
                          <div style={{ padding: "10px 14px", background: "#FEF3C7", border: "1px solid #FCD34D", borderRadius: 8, fontSize: "0.82rem", color: "#92400E", display: "flex", alignItems: "center", gap: 8 }}>
                            <Info size={16} />
                            <span>No exact flight matches found, but here are available alternatives:</span>
                          </div>

                          {servivueloAlternatives.map((flight, idx) => {
                            const depParsed = parseFlightDateTime(flight.departure_time, flightDate)
                            const arrParsed = parseFlightDateTime(flight.arrival_time, flightDate)
                            const depTime = depParsed.displayTime
                            const arrTime = arrParsed.displayTime
                            const airlineName = getAirlineName(flight.airline)
                            const price = flight.total_price || flight.price_per_passenger || null

                            return (
                              <div
                                key={flight.offer_id || idx}
                                onClick={() => handleSelectFlight(flight)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  padding: "14px 18px",
                                  border: "1.5px solid #E2E8F0",
                                  borderRadius: 10,
                                  background: "#fff",
                                  cursor: "pointer"
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                  <div style={{ width: 38, height: 38, borderRadius: 8, background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    <Plane size={18} />
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 700, color: "#0F172A", fontSize: "0.92rem" }}>
                                      {flight.airline || "Alternative Flight"} {flight.flight_number || ""}
                                    </div>
                                    <div style={{ fontSize: "0.8rem", color: "#475569" }}>
                                      {flight.origin} ({depTime}) <ArrowRight size={12} style={{ verticalAlign: "-2px" }} /> {flight.destination} ({arrTime})
                                    </div>
                                  </div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                  {price && <span style={{ fontWeight: 700, color: "#059669" }}>€{Number(price).toFixed(2)}</span>}
                                  <button type="button" style={{ padding: "6px 14px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontSize: "0.8rem", fontWeight: 600 }}>
                                    Select
                                  </button>
                                </div>
                              </div>
                            )
                          })}
                        </>
                      ) : (
                        <div style={{ padding: "36px 16px", textAlign: "center", color: "#64748B", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                          <Plane size={36} style={{ opacity: 0.4 }} />
                          <div style={{ fontWeight: 600, color: "#1E293B", fontSize: "0.95rem" }}>
                            {servivueloMessage || "No commercial flights found for this route and date."}
                          </div>
                          {servivueloError && (
                            <div style={{ fontSize: "0.78rem", color: "#DC2626", maxWidth: 440 }}>
                              {servivueloError}
                            </div>
                          )}
                          <div style={{ fontSize: "0.82rem", color: "#64748B" }}>
                            You can try a different date or choose from our curated Popular Route Presets.
                          </div>
                          <button
                            type="button"
                            onClick={() => setFlightModalTab("presets")}
                            style={{
                              marginTop: 6,
                              padding: "8px 18px",
                              background: "#F1F5F9",
                              border: "1px solid #CBD5E1",
                              borderRadius: 6,
                              fontSize: "0.82rem",
                              fontWeight: 600,
                              color: "#1E293B",
                              cursor: "pointer"
                            }}
                          >
                            View Popular Route Presets
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ padding: "48px 16px", textAlign: "center", color: "#64748B", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>
                        <Plane size={26} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "1rem", color: "#0F172A" }}>
                          Live Servivuelo GDS Flight Search
                        </div>
                        <div style={{ fontSize: "0.82rem", color: "#64748B", marginTop: 4, maxWidth: 460 }}>
                          Enter your Origin and Destination airport codes above (e.g. MAD, BCN, CDG, JFK), choose your departure date, and click <strong>Search Flights</strong> to display real-time commercial airline schedules.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Popular Route Presets */}
            {flightModalTab === "presets" && (
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "16px 24px", borderBottom: "1px solid #F1F5F9" }}>
                  <div style={{ position: "relative" }}>
                    <Search size={18} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                    <input
                      value={flightSearchQuery}
                      onChange={(e) => setFlightSearchQuery(e.target.value)}
                      placeholder="Search airline, route, or airport (e.g. Reykjavik, New York, AF006, FI614)..."
                      style={{
                        width: "100%",
                        height: 40,
                        padding: "0 14px 0 38px",
                        border: "1.5px solid #CBD5E1",
                        borderRadius: 8,
                        fontSize: "0.88rem",
                        outline: "none",
                        boxSizing: "border-box"
                      }}
                      autoFocus
                    />
                  </div>
                </div>

                <div style={{ padding: "16px 24px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Curated International Flight Routes ({filteredFlightRoutes.length})
                  </div>

                  {filteredFlightRoutes.length === 0 ? (
                    <div style={{ padding: "32px 16px", textAlign: "center", color: "#64748B" }}>
                      <Plane size={32} style={{ margin: "0 auto 8px", opacity: 0.4 }} />
                      <div>No preset flights matching "{flightSearchQuery}".</div>
                      <div style={{ fontSize: "0.8rem", color: "#94A3B8", marginTop: 4 }}>
                        Tip: You can use the Live Flight Search tab to search any commercial route worldwide via Servivuelo!
                      </div>
                    </div>
                  ) : (
                    filteredFlightRoutes.map((route, rIdx) => (
                      <div
                        key={rIdx}
                        onClick={() => handleSelectFlight(route)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "12px 16px",
                          border: "1.5px solid #E2E8F0",
                          borderRadius: 8,
                          background: "#fff",
                          cursor: "pointer",
                          transition: "all 0.15s"
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F8FAFC" }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#E2E8F0"; e.currentTarget.style.background = "#fff" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                          <div style={{ width: 40, height: 40, borderRadius: 8, background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "0.85rem" }}>
                            <Plane size={19} />
                          </div>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontWeight: 700, color: "#0F172A", fontSize: "0.92rem" }}>{route.airline} {route.flightNumber}</span>
                              <span style={{ fontSize: "0.75rem", background: "#F1F5F9", color: "#475569", padding: "1px 6px", borderRadius: 4 }}>{route.duration}</span>
                            </div>
                            <div style={{ fontSize: "0.82rem", color: "#475569", marginTop: 2 }}>
                              <strong>{route.depCity} ({route.depCode})</strong> {route.depTime} <ArrowRight size={12} style={{ verticalAlign: "-2px" }} /> <strong>{route.arrCity} ({route.arrCode})</strong> {route.arrTime}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          style={{
                            padding: "6px 14px",
                            background: "#2563EB",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            fontSize: "0.8rem",
                            fontWeight: 600,
                            cursor: "pointer"
                          }}
                        >
                          Select
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div style={{ padding: "12px 24px", background: "#F8FAFC", borderTop: "1px solid #E2E8F0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.76rem", color: "#64748B", display: "flex", alignItems: "center", gap: 6 }}>
                <Lock size={12} />
                <span>Servivuelo GDS Connected</span>
                <span>•</span>
                <span>Directly fills itinerary flight schedule</span>
              </span>
              <button
                type="button"
                onClick={() => setIsFlightSearchModalOpen(false)}
                style={{ padding: "7px 16px", background: "#fff", border: "1px solid #CBD5E1", borderRadius: 6, fontSize: "0.82rem", fontWeight: 600, color: "#374151", cursor: "pointer" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image picker: upload / media library / website images (client 2.7) */}
      <MediaPicker
        open={Boolean(mediaPicker)}
        multiple={Boolean(mediaPicker?.multiple)}
        title={mediaPicker?.target === "section" ? "Section image" : "Add images"}
        onClose={() => setMediaPicker(null)}
        onSelect={(urls) => {
          const mp = mediaPicker
          if (!mp || !urls || urls.length === 0) return
          if (mp.target === "section") {
            setSectionImage(mp.secId, urls[0])
          } else if (mp.target === "item") {
            updateItemById(mp.secId, mp.itemId, it => {
              const currentImages = Array.isArray(it.images) && it.images.length ? it.images : (it.image ? [it.image] : [])
              const rest = currentImages.filter(img => img && !urls.includes(img))
              return { image: urls[0], images: [...urls, ...rest] }
            }, mp.index)
          }
          showToast(urls.length === 1 ? "Image added" : `${urls.length} images added`)
        }}
      />
    </div>
  )
}
