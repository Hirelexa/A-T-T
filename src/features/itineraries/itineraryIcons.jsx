import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  createLucideIcon,
  Accessibility, ArrowRight, Bath, Bed, Beer, Bike, Binoculars, BookOpen, BowArrow, Building2,
  Bus, Camera, Car, CarTaxiFront, ChefHat, CircleCheck, CircleUser, CircleX, CloudSun, Coffee,
  Compass, Dumbbell, FileText, Fish, Flag, Flame, Flower2, Footprints, Globe, Goal, GraduationCap,
  Hamburger, HandHeart, Helicopter, House, Image as ImageIcon, Info, Kayak, Landmark, Leaf, Lightbulb,
  Link as LinkIcon, Luggage, Mail, Map as MapIcon, MapPin, Martini, Megaphone, MessageCircle, Motorbike, Mountain, MountainSnow,
  MousePointerClick, Music, Palette, Paperclip, PawPrint, PersonStanding, Pizza, Plane, PlaneLanding,
  PlaneTakeoff, Play, Route, Ship, Snowflake, Soup, Tag, Tent, Ticket, TrainFront,
  TramFront, TreePalm, TriangleAlert, Trophy, Users, Utensils, Waves, WavesLadder, Wine,
} from "lucide-react"

// lucide-react 1.x no longer ships brand logos; same stroke style as the rest.
const Facebook = createLucideIcon("facebook", [
  ["path", { d: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z", key: "fb" }],
])
const Instagram = createLucideIcon("instagram", [
  ["rect", { width: "20", height: "20", x: "2", y: "2", rx: "5", ry: "5", key: "ig1" }],
  ["path", { d: "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z", key: "ig2" }],
  ["line", { x1: "17.5", x2: "17.51", y1: "6.5", y2: "6.5", key: "ig3" }],
])

// Icon names stored on itinerary items (item.icon, transport mode icon, item
// type) → lucide component. The stored names are the data contract and do not
// change; only how they are drawn does.
export const ITINERARY_ICONS = {
  // accommodation
  bed: Bed, home: House, building: Building2, hotel: Building2, tent: Tent, accommodation: Bed,
  // activity
  camera: Camera, binoculars: Binoculars, ticket: Ticket, bicycle: Bike, users: Users, group: Users,
  ski: MountainSnow, attraction: Landmark, graduation: GraduationCap, golf: Flag, pray: HandHeart,
  music: Music, soccer: Goal, football: Trophy, hiking: Footprints, mountain: Mountain, chef: ChefHat,
  yoga: Flower2, spa: Bath, beach: TreePalm, swimming: WavesLadder, snorkeling: Fish, surfing: Waves,
  kayaking: Kayak, boat: Ship, leaf: Leaf, sledding: Snowflake, campfire: Flame, palette: Palette,
  dumbbell: Dumbbell, archery: BowArrow, horse: PawPrint, running: PersonStanding,
  activity: Ticket, tour: Camera,
  // general / information / highlight
  compass: Compass, book: BookOpen, location: MapPin, weather: CloudSun, check: CircleCheck,
  x: CircleX, info: Info, warning: TriangleAlert, megaphone: Megaphone, lightbulb: Lightbulb,
  userCircle: CircleUser, accessibility: Accessibility, mail: Mail, facebook: Facebook,
  instagram: Instagram, whatsapp: MessageCircle, information: Info, highlight: Megaphone,
  // meal
  utensils: Utensils, riceBowl: Soup, coffee: Coffee, wine: Wine, cocktail: Martini, glass: Martini,
  beer: Beer, pizza: Pizza, burger: Hamburger, food: Hamburger, meal: Utensils, restaurant: Utensils,
  // transport
  car: Car, bus: Bus, train: TrainFront, ship: Ship, taxi: CarTaxiFront, motorcycle: Motorbike,
  helicopter: Helicopter, path: Route, walking: Footprints, metro: TramFront, own: Luggage,
  other: ArrowRight, transport: Car,
  // flight
  airplane: Plane, takeoff: PlaneTakeoff, landing: PlaneLanding, globe: Globe, flight: Plane,
  // content blocks
  pricing: Tag, video: Play, attachment: Paperclip, link: LinkIcon, map: MapIcon, bookingButton: MousePointerClick,
  image: ImageIcon, text: FileText,
}

export function getItineraryIcon(name, fallback = Info) {
  return (name && ITINERARY_ICONS[name]) || fallback
}

/** Renders the icon stored on an itinerary item (unknown/legacy values → fallback). */
export function ItineraryIcon({ name, fallback = Info, size = 16, ...props }) {
  const Icon = getItineraryIcon(name, fallback)
  return <Icon size={size} aria-hidden="true" focusable="false" {...props} />
}

/**
 * Same icon as an SVG string, for the HTML built for the print/PDF window.
 * `name` may also be a lucide component.
 */
export function itineraryIconSvg(name, { size = 14, color = "currentColor", fallback = Info, style = "" } = {}) {
  const Icon = typeof name === "string" || !name ? getItineraryIcon(name, fallback) : name
  return renderToStaticMarkup(
    <Icon
      size={size}
      color={color}
      aria-hidden="true"
      focusable="false"
      style={{ display: "inline-block", verticalAlign: "-2px", flexShrink: 0, ...parseStyle(style) }}
    />
  )
}

function parseStyle(css) {
  if (!css) return {}
  return Object.fromEntries(
    css.split(";").map(p => p.split(":")).filter(([k, v]) => k && v)
      .map(([k, v]) => [k.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase()), v.trim()])
  )
}
