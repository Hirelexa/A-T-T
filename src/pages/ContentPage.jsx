import { Fragment, useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { contentApi, packagesApi, testimonialsApi, eventCategoriesApi, eventOffersApi, eventProcessStepsApi, statsApi, pageGalleriesApi, isAdmin, siteStatsApi, reviewsApi, uploadsApi, itineraryDocsApi, cmsPagesApi, toursCmsPagesApi, cmsFormsApi, tripsCmsFormsApi, websiteTripsApi, toursApi, paymentsApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import { brevoContactsApi } from "../lib/brevoApi"
import NewsPage from "./NewsPage"
import CalendarSection from "../components/CalendarSection"
import TripMenuContent from "../components/TripMenuContent"
import CustomPagesContent from "../components/CustomPagesContent"
import CataloguePdfsEditor from "../components/CataloguePdfsEditor"
import TripsReviewsManager from "../components/TripsReviewsManager"
import IconPicker, { IconGlyph } from "../components/IconPicker"
import ImageDropzone from "../components/ImageDropzone"
import SeoEditor from "../components/SeoEditor"
import TripPhotoPicker from "../components/TripPhotoPicker"
import { formatDate } from "../utils/dates"
import DateInput from "../components/DateInput"
import { Globe, Sparkles, Tag, ShieldCheck, X, ExternalLink, Package, Gift, Star, ClipboardList, Newspaper, FolderOpen, Footprints, MessageSquareQuote, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, ArrowLeft, ArrowRight, ImagePlus } from "lucide-react"
import RichTextEditor from "../features/my-trips/components/RichTextEditor"
import { toRichEditorHtml } from "../features/my-trips/utils/richText"

// `modules` marks which Content Module(s) (Trips/Tours) a tab applies to.
// The sidebar only shows tabs relevant to the module currently selected in
// the Content Module dropdown.
const TABS = [
  { id: "home-page", label: "Home Page", modules: ["trips", "tours"], pageKey: "home" },
  { id: "trips-page", label: "Trips Page (Map & Filters)", modules: ["trips"], pageKey: "trips" },
  { id: "club-page", label: "Architecture Trips CLUB Page", modules: ["trips"], pageKey: "club" },
  { id: "services-page", label: "Services Page", modules: ["trips"], pageKey: "services" },
  { id: "about-page", label: "About Page", modules: ["trips", "tours"], pageKey: "about" },
  { id: "contact-page", label: "Contact Page", modules: ["trips", "tours"], pageKey: "contact" },
  { id: "calendar", label: "Calendar", modules: ["trips"] },
  { id: "discounts", label: "Discounts", modules: ["trips"] },
  { id: "tailor-made-page", label: "Tailor Made Tours Page", modules: ["tours"], pageKey: "tailor-made" },
  { id: "workshops-page", label: "Workshops Page", modules: ["tours"], pageKey: "workshops" },
  { id: "talks-page", label: "Talks Page", modules: ["tours"], pageKey: "talks" },
  { id: "csr-page", label: "CSR Page", modules: ["tours"], pageKey: "csr" },
  { id: "events-page", label: "Events Page", modules: ["tours"], pageKey: "events" },
  { id: "tour-packages-page", label: "Tour Packages — Page Content", modules: ["tours"], pageKey: "tour-packages" },
  { id: "tours-display-page", label: "Tours Catalogue Page", modules: ["tours"], pageKey: "tours-display" },
  { id: "destinations-page", label: "Destinations Page", modules: ["tours"], pageKey: "destinations" },
  { id: "city-pages", label: "City Pages (city, texts, SEO)", modules: ["tours"] },
  { id: "blog-page", label: "Blog Listing Page", modules: ["tours"], pageKey: "blog" },
  { id: "reviews-page", label: "Reviews Listing Page", modules: ["tours"], pageKey: "reviews" },
  { id: "newsletter-page", label: "Newsletter Page", modules: ["tours"], pageKey: "newsletter" },
  { id: "legal-note-page", label: "Legal Note Page", modules: ["tours"], pageKey: "legal-note" },
  { id: "global-header", label: "Global Header", modules: ["trips"], pageKey: "global-header" },
  { id: "trip-menu", label: "Menu Management", modules: ["trips"] },
  { id: "custom-pages", label: "Website Pages & URLs", modules: ["trips"] },
  { id: "global-footer", label: "Global Footer", modules: ["trips", "tours"], pageKey: "global-footer" },
  { id: "forms", label: "Forms", modules: ["trips", "tours"] },
  { id: "newsletter-form", label: "Newsletter Form", modules: ["trips"] },
  { id: "posts", label: "Blog Posts", modules: ["tours"] },
  // { id: "packages", label: "Tour Packages", modules: ["tours"] },
  { id: "reviews", label: "Reviews", modules: ["trips", "tours"] },
  { id: "testimonials", label: "Testimonials", modules: ["tours"] },
  // { id: "event-categories", label: "Event Categories", modules: ["tours"] },
  // { id: "event-offers", label: "Event Offers", modules: ["tours"] },
  // { id: "event-steps", label: "Event Steps", modules: ["tours"] },
  { id: "stats", label: "Company Stats", modules: ["trips", "tours"] },
  // { id: "page-galleries", label: "Page Galleries", modules: ["tours"] },
  // { id: "news", label: "News Articles", modules: ["tours"] },
]

// Per-page field configuration for the tailored page-content tabs above.
// Each page's `slug` matches its seeded CmsPage slug; each section lists only
// the fields that actually exist on that page, with human labels instead of
// raw section keys, so admins see exactly what's editable — nothing generic.
//
// Optional per-section keys used by the generic editor (GenericPageContent):
//   help / itemsHelp            — explanatory text under the section / item list
//   itemFieldTypes              — { image_url: "icon" | "tripPhoto" } (default: image upload);
//                                 { link_url: "image" } = link_url holds an uploaded picture
//                                 (upload field, saved on upload, same in every language)
//   fixedLang                   — always save the section in this language (e.g. "ENG")
// Field-level: type "icon" (IconPicker); `jsonMirror` on a select also stores
// the value in the section's language-independent media_json under that key.
// Trips pages with an SEO card at the end of their editor (client feedback
// 05/12, C5): page key → path on the trips website.
const TRIPS_SEO_PATHS = { home: "/", trips: "/trips", club: "/club", services: "/services", about: "/about", contact: "/contact" }
// SEO Management Phase 1: the Tours pages get the same SEO card (site "tours").
const TOURS_SEO_PATHS = {
  home: "/", tours: "/tours", contact: "/contact", about: "/about", "tailor-made": "/tailor-made-tours",
  workshops: "/architecture-workshops", talks: "/architecture-talks", csr: "/csr", events: "/events",
  "tour-packages": "/tour-packages", "tours-display": "/tours-display", destinations: "/destinations",
  blog: "/blog", reviews: "/reviews", newsletter: "/newsletter", "legal-note": "/legal-note",
}

const PENALTY_ROWS_HELP = "Rows appear in this order; edit per language with the language selector. Adding, deleting or moving a row applies to every language."

// Row field helpers (QA 12/12 batch 2): a dropdown for a language-independent
// row value, and the note shown when such a value is locked outside English.
const SOCIAL_PLATFORM_OPTIONS = [
  { value: "linkedin", label: "LinkedIn" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "other", label: "Other (globe icon)" },
]
function ItemSelect({ value, options, onChange, disabled }) {
  const known = options.some(o => o.value === (value || ""))
  return (
    <select style={{ ...s.input, height: 34, cursor: disabled ? "not-allowed" : "pointer" }} value={value || ""} disabled={disabled} onChange={e => onChange(e.target.value)}>
      {!known && <option value={value || ""}>{value || "—"}</option>}
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}
function SharedNote() {
  return <div style={{ fontSize: "0.7rem", color: "#875f10", marginTop: 4 }}>Same in every language — edit it in English.</div>
}

const TRIPS_PAGE_CONFIGS = {
  home: {
    slug: "home",
    sections: [
      { key: "header_marquee", label: "Top Header Marquee (Site Top Bar)", fields: [
        { name: "title", label: "Marquee Text (leave blank to hide completely)", type: "text" },
        { name: "subtitle", label: "Animation Mode", type: "select", options: [
          { value: "animated", label: "Animated (scrolling marquee)" },
          { value: "paused", label: "Paused (static, no motion)" },
          { value: "disabled", label: "Disabled (hidden)" },
        ] },
        { name: "image_url", label: "Link URL (optional click destination, e.g. /destinations or https://...)", type: "text" },
      ] },
      { key: "hero", label: "Hero Section", fields: [
        { name: "title", label: "Hero Heading (Text displayed over images)", type: "textarea" },
        { name: "subtitle", label: "Hero Subheading / Tagline", type: "text" },
        { name: "media_json", label: "Hero Media & Slot Links", type: "heroMedia" },
        { name: "body", label: "Hero Text Typography & Formatting Options", type: "heroStyling" },
      ] },
      { key: "architecture_trips_club", label: "Architecture Trips CLUB (Homepage Section)", fields: [
        { name: "title", label: "Section Title (e.g. ARCHITECTURE TRIPS CLUB)", type: "text" },
        { name: "subtitle", label: "Subtext / Description", type: "textarea" },
        { name: "media_json", label: "The 3 Club Images or Videos & Slot Links", type: "heroMedia" },
        { name: "image_url", label: "Main Destination Link URL (default: /club)", type: "text" },
        { name: "body", label: "CTA Button Text (e.g. Explore The Club)", type: "text" },
      ] },
      { key: "map_marquee_top", label: "Map Marquee — Top Line", fields: [
        { name: "title", label: "Marquee Text (leave blank to hide completely)", type: "text" },
        { name: "subtitle", label: "Animation Mode", type: "select", options: [
          { value: "animated", label: "Animated (scrolling marquee)" },
          { value: "paused", label: "Paused (static, no motion)" },
          { value: "disabled", label: "Disabled (hidden)" },
        ] },
        { name: "image_url", label: "Link URL (optional click destination)", type: "text" },
      ] },
      { key: "map_marquee_bottom", label: "Map Marquee — Bottom Line", fields: [
        { name: "title", label: "Marquee Text (leave blank to hide completely)", type: "text" },
        { name: "subtitle", label: "Animation Mode", type: "select", options: [
          { value: "animated", label: "Animated (scrolling marquee)" },
          { value: "paused", label: "Paused (static, no motion)" },
          { value: "disabled", label: "Disabled (hidden)" },
        ] },
        { name: "image_url", label: "Link URL (optional click destination)", type: "text" },
      ] },
      { key: "scheduled_packages", label: "Scheduled Open Travel Packages", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "subtitle", label: "Subheading (e.g. The best architectural destinations worldwide)", type: "text" },
        { name: "body", label: "Contact Notice Text (e.g. Contact us for information on current open trips)", type: "text" },
        { name: "image_url", label: "Fast Marquee Text (leave blank to hide completely)", type: "text" },
      ] },
      { key: "build_your_trip", label: "Build Your Trip", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "subtitle", label: "Subheading", type: "text" },
        { name: "body", label: "Intro Line / Description", type: "textarea" },
      ], hasItems: true, itemsLabel: "The Process Steps (in display order)", itemFields: ["title", "body"], itemFieldLabels: { title: "Step Heading", body: "Step Text" } },
      { key: "build_your_trip_cta", label: "Build Your Trip — Button & Footer Content", fields: [
        { name: "title", label: "Button Text (links to the Make Your Own Trip builder)", type: "text" },
        { name: "subtitle", label: "Button Link URL (default: /make-your-own-trip)", type: "text" },
        { name: "body", label: "Content Displayed Below Section", type: "textarea" },
      ] },
      { key: "customize_your_trip", label: "Customize Your Trip", fields: [
        { name: "title", label: "Section Heading", type: "text" },
        { name: "subtitle", label: "Subheading / Supporting Text", type: "text" },
        { name: "body", label: "Content / Intro Paragraph", type: "textarea" },
      ], hasItems: true, itemsLabel: "Featured Custom Trips / Content (leave empty to display default MOT trips)", itemFields: ["title", "subtitle", "body", "link_url", "image_url"], itemFieldLabels: { title: "Trip Title", subtitle: "Destination / Eyebrow", body: "Starting Price / Info", link_url: "Customizer Link Slug", image_url: "Cover Image" } },
      { key: "proposed_trips", label: "Proposed Architecture Trips (The 4 Boxes)", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "subtitle", label: "Subheading", type: "text" },
        { name: "body", label: "Closing Paragraph", type: "textarea" },
      ], hasItems: true, itemsLabel: "The 4 boxes",
        itemsHelp: "The 4 boxes: See our trips catalogue · CO₂ commitment · Travel CLUB · Reviews (the website shows Travel CLUB as the first big box and the catalogue as the small box on the bottom row, whatever the order here). Use real Artchitectours trip photos — upload one or click “Choose from trip photos”. Recommended links: catalogue → /trips?type=catalog · CO₂ → /about#csr · Club → /club · Reviews → /about#reviews.",
        itemFields: ["title", "subtitle", "link_url", "image_url"], itemFieldLabels: { title: "Box title", subtitle: "Small label above the title (e.g. Catalogue)", link_url: "Link (e.g. /club or /trips?type=catalog)", image_url: "Image" }, itemFieldTypes: { image_url: "tripPhoto" } },
      { key: "catalogue_download", label: "Trips Catalogue PDF (homepage “See our trips catalogue” tile + “Download the catalogue (PDF)” button)", autoSaves: true, fields: [
        // Per-language PDFs live in media_json ({"pdfs":{"ENG","ESP","FRA"}}); image_url keeps the English one (legacy).
        { name: "media_json", label: "Catalogue PDF — visitors download it from the homepage “See our trips catalogue” tile and from the “Download the catalogue (PDF)” button in the “Architecture Trips Catalogue” section. They must give their email first: a lead is created and the PDF is emailed to them.", type: "cataloguePdfs", help: "The email has the PDF in the site's language; if a language has no PDF the English one is sent. With no PDF uploaded at all, the email contains a link to the catalogue page instead." },
      ] },
      { key: "faq", label: "FAQ Section", fields: [
        { name: "subtitle", label: "Eyebrow / Tag (e.g. FAQ)", type: "text" },
        { name: "title", label: "Section Heading (e.g. Frequently asked questions)", type: "text" },
        { name: "body", label: "Supporting Content / Intro", type: "textarea" },
      ], hasItems: true, itemsLabel: "Questions & Answers", itemFields: ["title", "body"], itemFieldLabels: { title: "Question", body: "Answer" } },
      { key: "newsletter", label: "Newsletter Button & Modal (Home Page)", fields: [
        { name: "title", label: "Button Label (e.g. Newsletter)", type: "text" },
        { name: "subtitle", label: "Modal Heading (e.g. Subscribe to our Newsletter)", type: "text" },
        { name: "body", label: "Modal Intro / Description", type: "textarea" },
      ] },
    ],
  },
  trips: {
    slug: "trips",
    sections: [
      { key: "map_labels", label: "Map & Toolbar Labels and Colors", fields: [
        { name: "title", label: "Filter Toolbar Title (default: Filter / Zoom:)", type: "text" },
        { name: "subtitle", label: "Schedule Trip Button Label (default: Schedule Trip)", type: "text" },
        { name: "body", label: "All Labels JSON Config (e.g. {\"all\": \"All\", \"scheduleTrip\": \"Schedule Trip\", \"finish\": \"Finish\", \"otherTrips\": \"Other Trips\", \"customizeBook\": \"Customize & Book\", \"reset\": \"Reset Map\"})", type: "textarea" },
        { name: "media_json", label: "Button & Map Dot Colors", type: "mapColors" },
      ] },
      { key: "map_marquee_top", label: "Map Marquee — Top Line", fields: [
        { name: "title", label: "Marquee Text (leave blank to hide completely)", type: "text" },
        { name: "subtitle", label: "Animation Mode", type: "select", options: [
          { value: "animated", label: "Animated (scrolling marquee)" },
          { value: "paused", label: "Paused (static, no motion)" },
          { value: "disabled", label: "Disabled (hidden)" },
        ] },
        { name: "image_url", label: "Link URL (optional click destination)", type: "text" },
      ] },
      { key: "map_marquee_bottom", label: "Map Marquee — Bottom Line", fields: [
        { name: "title", label: "Marquee Text (leave blank to hide completely)", type: "text" },
        { name: "subtitle", label: "Animation Mode", type: "select", options: [
          { value: "animated", label: "Animated (scrolling marquee)" },
          { value: "paused", label: "Paused (static, no motion)" },
          { value: "disabled", label: "Disabled (hidden)" },
        ] },
        { name: "image_url", label: "Link URL (optional click destination)", type: "text" },
      ] },
    ],
  },
  club: {
    slug: "club",
    sections: [
      { key: "hero", label: "Club Hero — Heading, Eyebrow & Media", fields: [
        { name: "title", label: "Club Title / Main Heading", type: "text" },
        { name: "subtitle", label: "Hero Subtitle / Description", type: "textarea" },
        { name: "body", label: "Eyebrow Badge Text (e.g. Private Members Collective)", type: "text" },
        { name: "image_url", label: "Cover Background Image or Video URL", type: "image" },
      ] },
      { key: "hero_cta", label: "Hero Action Buttons & Links", fields: [
        { name: "title", label: "Primary Button Label (e.g. Apply for Membership)", type: "text" },
        { name: "subtitle", label: "Primary Button Link / Anchor (e.g. #join)", type: "text" },
        { name: "body", label: "Secondary Button Label (e.g. Member Privileges)", type: "text" },
        { name: "image_url", label: "Secondary Button Link / Anchor (e.g. #privileges)", type: "text" },
      ] },
      { key: "privileges", label: "Member Privileges & Benefits", fields: [
        { name: "subtitle", label: "Section Eyebrow (e.g. Privileges & Benefits)", type: "text" },
        { name: "title", label: "Section Heading (e.g. Why Join the Club)", type: "text" },
        { name: "body", label: "Intro Narrative / Description", type: "textarea" },
      ], hasItems: true, itemsLabel: "Club Benefit Cards", itemsHelp: "One card per benefit, in display order, each with its own icon and an optional picture shown at the top of the card (landscape photos work best; cards without a picture show only the icon and text). The picture is saved as soon as it is uploaded and is the same in every language. The Passport benefit (always shown, under these cards) is set in the “Passport” sections below.", itemFields: ["subtitle", "title", "body", "image_url", "link_url"], itemFieldLabels: { subtitle: "Card Number / Tag (e.g. 01, 02)", title: "Benefit Title", body: "Description", image_url: "Icon", link_url: "Picture (optional)" }, itemFieldTypes: { image_url: "icon", link_url: "image" } },
      { key: "passport_benefit", label: "Passport — Section number, icon, heading & intro (“05 / Your Artchitectours Passport”)", help: "The Artchitectours Passport is part of the Club membership: there is no separate passport registration or form. The rest of the Passport block is edited in the “Passport — …” sections that follow.", fields: [
        { name: "subtitle", label: "Section number (e.g. 05)", type: "text" },
        { name: "title", label: "Heading (e.g. Your Artchitectours Passport)", type: "text" },
        { name: "body", label: "Intro text — say it comes with the membership", type: "textarea" },
        { name: "image_url", label: "Icon", type: "icon" },
      ] },
      { key: "passport_banner", label: "Passport — Banner", help: "The picture at the top of the Passport block. The current picture already shows “Passport Artchitectours”: leave the title and subtitle empty unless you upload a plain photo.", fields: [
        { name: "image_url", label: "Banner picture", type: "image" },
        { name: "title", label: "Title over the picture (optional)", type: "text" },
        { name: "subtitle", label: "Subtitle over the picture (optional)", type: "text" },
        { name: "body", label: "Badge (e.g. Included with Club membership — empty = no badge)", type: "text" },
      ] },
      { key: "passport_steps", label: "Passport — How it works (step cards)", fields: [], hasItems: true, itemsLabel: "Step cards", itemsHelp: "One card per step, in display order. Adding, deleting or moving a card applies to every language.", itemFields: ["subtitle", "title"], itemFieldLabels: { subtitle: "Step number (e.g. 1)", title: "Step text" } },
      { key: "passport_trips", label: "Passport — Discount table: full trips & tours", fields: [
        { name: "title", label: "Table title (e.g. Full trips & tours)", type: "text" },
      ], hasItems: true, itemsLabel: "Discount rows", itemsHelp: PENALTY_ROWS_HELP, itemFields: ["title", "body"], itemFieldLabels: { title: "Tier (e.g. From 2 trips)", body: "Discount (e.g. 5% off)" } },
      { key: "passport_visits", label: "Passport — Discount table: guided visits", help: "Check the tiers go up: today “From 5–6 visits” (15%) is lower than “From 3–4 visits” (20%).", fields: [
        { name: "title", label: "Table title (e.g. Guided visits (4h / 8h))", type: "text" },
      ], hasItems: true, itemsLabel: "Discount rows", itemsHelp: PENALTY_ROWS_HELP, itemFields: ["title", "body"], itemFieldLabels: { title: "Tier (e.g. From 2 visits)", body: "Discount (e.g. 10% off)" } },
      { key: "passport_footer", label: "Passport — Footnote & Join button", fields: [
        { name: "title", label: "Footnote under the tables", type: "textarea" },
        { name: "subtitle", label: "Button text (e.g. Join the Club to get your Passport)", type: "text" },
        { name: "image_url", label: "Button link (e.g. #join = the membership form)", type: "text", shared: true },
        { name: "body", label: "Note next to the button (empty = no note)", type: "textarea" },
      ] },
      { key: "membership_cta", label: "Membership Application — Eyebrow, Heading & Intro", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. Membership by Application)", type: "text" },
        { name: "title", label: "Heading (e.g. Request Club Membership)", type: "text" },
        { name: "body", label: "Intro text", type: "textarea" },
      ] },
      { key: "membership_notice", label: "Membership Application — Passport notice above the form", fields: [
        { name: "title", label: "Notice (empty = not shown)", type: "textarea" },
      ] },
      { key: "membership_fields", label: "Membership Application — Field labels & placeholders", fixedItems: true, fields: [], hasItems: true, itemsLabel: "Form fields", itemsHelp: "The form always has these five fields, in this order. Edit the label and the example text shown inside each field, per language.", itemFields: ["title", "subtitle", "link_url"], itemFieldLabels: { title: "Label", subtitle: "Placeholder (example text inside the field; empty = none)", link_url: "Field" }, itemFieldTypes: { link_url: "readonly" } },
      { key: "membership_professions", label: "Membership Application — Affiliation / Profession options", fields: [], hasItems: true, itemsLabel: "Options", itemsHelp: "Add, remove or reorder the options of the Affiliation / Profession list (the first one is preselected). The value is stored with each application and is the same in every language — keep it unchanged for an existing option.", sharedItemFields: ["link_url"], itemFields: ["title", "link_url"], itemFieldLabels: { title: "Option shown", link_url: "Value stored with the application (e.g. architect)" } },
      { key: "membership_privacy", label: "Membership Application — Privacy checkbox", fields: [
        { name: "title", label: "Checkbox text", type: "textarea" },
        { name: "subtitle", label: "Link text (e.g. Privacy policy)", type: "text" },
        { name: "image_url", label: "Link URL (e.g. /legal-note)", type: "text", shared: true },
      ] },
      { key: "membership_form", label: "Membership Application — Submit button & confirmation", fields: [
        { name: "title", label: "Submit button text", type: "text" },
        { name: "subtitle", label: "Confirmation heading (e.g. Application Received)", type: "text" },
        { name: "body", label: "Confirmation message (supports {name} and {email})", type: "textarea" },
        { name: "image_url", label: "“Submit another” button text", type: "text" },
      ] },
      { key: "membership_messages", label: "Membership Application — Passport line & error messages", fields: [
        { name: "body", label: "Passport line in the confirmation (empty = not shown)", type: "textarea" },
        { name: "title", label: "Error message when the application cannot be sent", type: "textarea" },
        { name: "subtitle", label: "Message when the email is already a Club member", type: "textarea" },
      ] },
      { key: "membership_recipients", label: "Membership Application — Who receives the applications", fixedLang: "ENG", help: "Every application is saved in Admin → Inquiries (tag club_applicant) and emailed to these addresses. Empty = the team emails of Site settings → Company & email settings.", fields: [
        { name: "body", label: "Email addresses (one per line)", type: "textarea" },
      ] },
    ],
  },
  services: {
    slug: "services",
    sections: [
      { key: "overview", label: "Services Overview — Eyebrow, Heading & Intro", fields: [
        { name: "subtitle", label: "Eyebrow", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Intro", type: "textarea" },
      ] },
      { key: "group-trips", label: "Student Trips — Card & page title, tag, description, picture", help: "The card on the Services page and the title of the service page.", fields: [
        { name: "title", label: "Title", type: "text" },
        { name: "subtitle", label: "Tag on the card / next to the number (e.g. Educational)", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
        { name: "image_url", label: "Picture", type: "image" },
      ] },
      { key: "group-trips_meta", label: "Student Trips — Subtitle line & enquiry button", fields: [
        { name: "subtitle", label: "Line next to the number on the service page", type: "text" },
        { name: "title", label: "Enquiry button text (empty = no button)", type: "text" },
      ] },
      { key: "group-trips_narrative", label: "Student Trips — Intro paragraphs", fields: [
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "group-trips_callouts", label: "Student Trips — Highlight boxes", fields: [
        { name: "subtitle", label: "Small label of each box ({n} = 01, 02… e.g. Academic Advantage {n})", type: "text" },
      ], hasItems: true, itemsLabel: "Boxes", itemFields: ["title", "body"], itemFieldLabels: { title: "Box Heading", body: "Box Text" } },
      { key: "group-trips_care", label: "Student Trips — Bullet list", fields: [
        { name: "title", label: "List heading (e.g. We Take Care Of:)", type: "text" },
      ], hasItems: true, itemsLabel: "Bullets", itemFields: ["title"], itemFieldLabels: { title: "Bullet Text" } },
      { key: "group-trips_cta", label: "Student Trips — Proposal card (left column)", fields: [
        { name: "subtitle", label: "Eyebrow", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
      { key: "custom-itineraries", label: "Custom Itineraries — Card & page title, tag, description, picture", help: "The card on the Services page and the title of the service page.", fields: [
        { name: "title", label: "Title", type: "text" },
        { name: "subtitle", label: "Tag on the card / next to the number (e.g. Educational)", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
        { name: "image_url", label: "Picture", type: "image" },
      ] },
      { key: "custom-itineraries_meta", label: "Custom Itineraries — Subtitle line & enquiry button", fields: [
        { name: "subtitle", label: "Line next to the number on the service page", type: "text" },
        { name: "title", label: "Enquiry button text (empty = no button)", type: "text" },
      ] },
      { key: "custom-itineraries_narrative", label: "Custom Itineraries — Intro paragraphs", fields: [
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "custom-itineraries_callouts", label: "Custom Itineraries — Highlight boxes", fields: [
        { name: "subtitle", label: "Small label of each box ({n} = 01, 02… e.g. Professional Focus {n})", type: "text" },
      ], hasItems: true, itemsLabel: "Boxes", itemFields: ["title", "body"], itemFieldLabels: { title: "Box Heading", body: "Box Text" } },
      { key: "custom-itineraries_care", label: "Custom Itineraries — Bullet list", fields: [
        { name: "title", label: "List heading (e.g. Tailor-Made Scope:)", type: "text" },
      ], hasItems: true, itemsLabel: "Bullets", itemFields: ["title"], itemFieldLabels: { title: "Bullet Text" } },
      { key: "custom-itineraries_cta", label: "Custom Itineraries — Proposal card (left column)", fields: [
        { name: "subtitle", label: "Eyebrow", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
      { key: "corporate", label: "Corporate Journeys — Card & page title, tag, description, picture", help: "The card on the Services page and the title of the service page.", fields: [
        { name: "title", label: "Title", type: "text" },
        { name: "subtitle", label: "Tag on the card / next to the number (e.g. Educational)", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
        { name: "image_url", label: "Picture", type: "image" },
      ] },
      { key: "corporate_meta", label: "Corporate Journeys — Subtitle line & enquiry button", fields: [
        { name: "subtitle", label: "Line next to the number on the service page", type: "text" },
        { name: "title", label: "Enquiry button text (empty = no button)", type: "text" },
      ] },
      { key: "corporate_narrative", label: "Corporate Journeys — Intro paragraphs", fields: [
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "corporate_collectives", label: "Corporate Journeys — Target collectives", fields: [
        { name: "title", label: "Heading (e.g. Target Collectives & Organizations:)", type: "text" },
        { name: "subtitle", label: "Small label of each card ({n} = 01, 02… e.g. Collective {n})", type: "text" },
        { name: "body", label: "Link text ({title} = the card title, e.g. Explore {title} →)", type: "text" },
      ], hasItems: true, itemsLabel: "Collective cards", sharedItemFields: ["link_url"], itemFields: ["title", "body", "link_url"], itemFieldLabels: { title: "Card Heading", body: "Card Text", link_url: "The card links to" }, itemFieldTypes: { link_url: "select" }, itemFieldOptions: { link_url: [
        { value: "", label: "— no link —" },
        { value: "group-trips", label: "Student Trips page" },
        { value: "custom-itineraries", label: "Custom Itineraries page" },
        { value: "corporate", label: "Corporate Journeys page" },
      ] } },
      { key: "corporate_care", label: "Corporate Journeys — Bullet list", fields: [
        { name: "title", label: "List heading (e.g. Executive Scope & Services:)", type: "text" },
      ], hasItems: true, itemsLabel: "Bullets", itemFields: ["title"], itemFieldLabels: { title: "Bullet Text" } },
      { key: "corporate_cta", label: "Corporate Journeys — Proposal card (left column)", fields: [
        { name: "subtitle", label: "Eyebrow", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
      { key: "what_we_handle", label: "What We Handle (service cards)", help: "Each card shows its own description — fill the description for every card.", fields: [
        { name: "subtitle", label: "Eyebrow", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Intro", type: "textarea" },
      ], hasItems: true, itemsLabel: "Service cards", itemsHelp: "One card per service, in display order: title, its own description and an icon.", itemFields: ["title", "body", "image_url"], itemFieldLabels: { title: "Service", body: "Description", image_url: "Icon" }, itemFieldTypes: { image_url: "icon" } },
    ],
  },
  about: {
    slug: "about",
    sections: [
      { key: "mission", label: "01 / Company — Eyebrow, Heading & Paragraphs", fields: [
        { name: "subtitle", label: "Eyebrow (the website adds the number “01 /”)", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "mission_facts", label: "01 / Company — Year & caption under the heading", fields: [
        { name: "title", label: "Big figure (e.g. 2005)", type: "text" },
        { name: "subtitle", label: "Caption (e.g. Licensed Travel Agency · Headquartered in Barcelona)", type: "text" },
      ] },
      { key: "clients_intro", label: "02 / Clients — Eyebrow, Heading & Intro", fields: [
        { name: "subtitle", label: "Eyebrow (the website adds the number “02 /”)", type: "text" },
        { name: "title", label: "Section Heading", type: "text" },
        { name: "body", label: "Intro Text", type: "textarea" },
      ] },
      { key: "clients_badges", label: "02 / Clients — Badges next to the heading", fields: [
        { name: "title", label: "First badge (e.g. 60+ Global Partners — empty = hidden)", type: "text" },
        { name: "subtitle", label: "Second badge (e.g. Since 2005 — empty = hidden)", type: "text" },
      ] },
      { key: "clients_featured", label: "02 / Clients — Featured partners", fields: [
        { name: "title", label: "Box title (e.g. Featured Institutional Collaborators)", type: "text" },
      ], hasItems: true, itemsLabel: "Featured Partners", itemFields: ["title", "subtitle", "body"], itemFieldLabels: { title: "Partner Name", subtitle: "Tag / Type", body: "Location / Country" } },
      { key: "clients_list", label: "02 / Clients — Client directory", fields: [], hasItems: true, itemsLabel: "Clients", itemsHelp: "One card per client, in display order. The category is the filter the card belongs to and is the same in every language.", sharedItemFields: ["link_url"], itemFields: ["title", "subtitle", "link_url"], itemFieldLabels: { title: "Client Name", subtitle: "Location / Country", link_url: "Category (filter)" }, itemFieldTypes: { link_url: "select" }, itemFieldOptions: { link_url: [
        { value: "Institutions & Colleges", label: "Institutions & Colleges" },
        { value: "Universities & Schools", label: "Universities & Schools" },
        { value: "Architecture & Design Firms", label: "Architecture & Design Firms" },
        { value: "Corporate & Travel Networks", label: "Corporate & Travel Networks" },
      ] } },
      { key: "clients_cta", label: "02 / Clients — Bottom banner", fields: [
        { name: "subtitle", label: "Eyebrow", type: "text" },
        { name: "title", label: "Quote / Heading", type: "textarea" },
        { name: "body", label: "Button text (empty = no button)", type: "text" },
        { name: "image_url", label: "Button link (e.g. /contact)", type: "text", shared: true },
      ] },
      { key: "logo_marquee", label: "Trusted-By Logo Marquee", fields: [
        { name: "subtitle", label: "Caption Text", type: "text" },
        { name: "title", label: "Logo Names (separate each with \" · \")", type: "textarea" },
      ] },
      { key: "stats", label: "Figures (Countries visited · Clients per year · Founded)", fields: [], hasItems: true, itemsLabel: "Figures", itemsHelp: "An empty number shows the live figure from Site settings (Countries visited / Clients per year).", itemFields: ["title", "body"], itemFieldLabels: { title: "Number (empty = live figure)", body: "Caption" } },
      { key: "reviews_summary", label: "03 / Reviews — Google reviews box (manual figures)", help: "The overall rating shown above the reviews on the trips website (About page) while the live Google connection is not configured on the server; once it is, Google's live rating and total are shown instead. Filled with the client's 4.9 / 38 on 06/12 — update it when the Google figures change.", fields: [
        { name: "title", label: "Rating (e.g. 5.0)", type: "text" },
        { name: "subtitle", label: "Total number of Google reviews (e.g. 38)", type: "text" },
        { name: "body", label: "Link to the Google reviews listing", type: "text", help: "Full https://… address of the Google reviews page." },
      ] },
      { key: "booking_intro", label: "04 / Booking Conditions — Eyebrow, Heading & Preamble", fields: [
        { name: "subtitle", label: "Eyebrow (the website adds the number “04 /”)", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Preamble paragraphs (blank line between each; the last one is highlighted)", type: "textarea", help: "Write {licence} where the travel agency licence number goes: it is set once for the whole site in Site settings → Company & email settings → Licence number." },
      ] },
      { key: "booking_badge", label: "04 / Booking Conditions — Licence badge", fields: [
        { name: "title", label: "Badge text ({licence} = the licence number from Site settings)", type: "text" },
      ] },
      { key: "booking_travel_rules", label: "04 / Booking Conditions — Tab 1: Travel Services rules", fields: [
        { name: "title", label: "Tab label", type: "text" },
      ], hasItems: true, itemsLabel: "Rules", itemFields: ["title", "body"], itemFieldLabels: { title: "Rule Heading (e.g. \"1) Written Offer Approval:\")", body: "Rule Text" } },
      { key: "booking_travel_penalties", label: "04 / Booking Conditions — Tab 1: Penalty scale", fields: [
        { name: "subtitle", label: "Table Title", type: "text" },
        { name: "title", label: "Intro sentence", type: "textarea" },
        { name: "body", label: "Airfare footnote", type: "textarea" },
      ], hasItems: true, itemsLabel: "Penalty Scale Rows", itemsHelp: PENALTY_ROWS_HELP, itemFields: ["title", "body"], itemFieldLabels: { title: "Prior Time Before Departure (e.g. \"More than 90 days\")", body: "Cancellation Fee (e.g. \"15% of the price\")" } },
      { key: "booking_tours_rules", label: "04 / Booking Conditions — Tab 2: Guided Tours rules", fields: [
        { name: "title", label: "Tab label", type: "text" },
      ], hasItems: true, itemsLabel: "Rules", itemFields: ["title", "body"], itemFieldLabels: { title: "Rule Heading", body: "Rule Text" } },
      { key: "booking_tours_penalties", label: "04 / Booking Conditions — Tab 2: Penalty scale", fields: [
        { name: "subtitle", label: "Table Title", type: "text" },
        { name: "title", label: "Intro sentence", type: "textarea" },
        { name: "body", label: "Notice (e.g. \"Legal Jurisdiction: …\")", type: "textarea" },
      ], hasItems: true, itemsLabel: "Penalty Scale Rows", itemsHelp: PENALTY_ROWS_HELP, itemFields: ["title", "body"], itemFieldLabels: { title: "Notice Period Before Tour (e.g. \"More than 30 days\")", body: "Cancellation Fee (e.g. \"No charge (0%)\")" } },
      { key: "booking_legal", label: "04 / Booking Conditions — Tab 3: Legal & Exclusions", fields: [
        { name: "title", label: "Tab label", type: "text" },
      ], hasItems: true, itemsLabel: "Legal & Exclusion Cards", itemFields: ["title", "body"], itemFieldLabels: { title: "Card Heading", body: "Card Text (blank line = new paragraph)" } },
      { key: "csr_eyebrow", label: "05 / CSR — Eyebrow", fields: [
        { name: "title", label: "Eyebrow (the website adds the number “05 /”)", type: "text" },
      ] },
      { key: "csr_intro", label: "05 / CSR — Heading & Intro", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "subtitle", label: "Line under the heading (empty = hidden)", type: "text" },
        { name: "body", label: "Intro", type: "textarea" },
      ] },
      { key: "csr_unicef", label: "05 / CSR — UNICEF tab", fields: [
        { name: "title", label: "Tab heading (e.g. UNICEF · Pymes Amigas)", type: "text" },
        { name: "subtitle", label: "Tag (e.g. Partner since 2021)", type: "text" },
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "csr_unicef_images", label: "05 / CSR — UNICEF pictures & caption", fields: [
        { name: "subtitle", label: "Caption under the two small pictures", type: "textarea" },
      ], hasItems: true, itemsLabel: "The 4 pictures (main · seal · two small)", itemFields: ["title", "image_url", "body"], itemFieldLabels: { title: "Label (admin reference only)", image_url: "Image", body: "Image description (for screen readers)" } },
      { key: "csr_unicef_stats", label: "05 / CSR — UNICEF figures", fields: [], hasItems: true, itemsLabel: "The 2 figures", itemFields: ["title", "body"], itemFieldLabels: { title: "Number (e.g. \"28.5M\")", body: "Caption" } },
      { key: "csr_co2", label: "05 / CSR — CO₂ tab", fields: [
        { name: "title", label: "Tab heading (e.g. CO₂ Footprint)", type: "text" },
        { name: "subtitle", label: "Tag (e.g. Carbon offsetting)", type: "text" },
        { name: "body", label: "Paragraph above the table", type: "textarea" },
      ] },
      { key: "csr_co2_table", label: "05 / CSR — CO₂ offset table", fields: [
        { name: "title", label: "Column 1 heading (e.g. Trip)", type: "text" },
        { name: "subtitle", label: "Column 2 heading (e.g. Days)", type: "text" },
        { name: "body", label: "Column 3 heading (e.g. CO₂ offset)", type: "text" },
      ], hasItems: true, itemsLabel: "Table Rows", itemFields: ["title", "subtitle", "body"], itemFieldLabels: { title: "Trip", subtitle: "Days", body: "CO₂ Offset" } },
      { key: "csr_co2_more", label: "05 / CSR — Paragraph under the table", fields: [
        { name: "body", label: "Paragraph (“LEED” and “BREEAM” are shown in bold)", type: "textarea" },
      ] },
      { key: "csr_co2_images", label: "05 / CSR — CO₂ pictures", fields: [
        { name: "title", label: "Heading over the project pictures (e.g. Projects we help support)", type: "text" },
      ], hasItems: true, itemsLabel: "The pictures (main · badge · then the project pictures)", itemFields: ["title", "image_url", "subtitle", "body"], itemFieldLabels: { title: "Label (admin reference only)", image_url: "Image", subtitle: "Label shown on hover (project pictures)", body: "Image description (for screen readers)" } },
      { key: "csr_principles", label: "05 / CSR — Principles", fields: [], hasItems: true, itemsLabel: "Principle Tiles", itemFields: ["title", "body"], itemFieldLabels: { title: "Title", body: "Body" } },
    ],
  },
  contact: {
    slug: "contact",
    sections: [
      { key: "hero", label: "Hero", fields: [
        { name: "title", label: "Heading (line break = new line)", type: "textarea" },
        { name: "image_url", label: "Hero Image", type: "image" },
      ] },
      { key: "info", label: "Contact Info", fields: [
        { name: "title", label: "Title (e.g. \"Tell us about your trip\")", type: "text" },
        { name: "body", label: "Body (intro paragraph)", type: "textarea" },
        { name: "subtitle", label: "Contact Info Lines (one per line, e.g. \"Email · info@artchitectours.com\")", type: "textarea" },
      ] },
      { key: "social", label: "Social Links", fields: [], hasItems: true, itemsLabel: "Social Links", sharedItemFields: ["link_url"], itemFields: ["title", "link_url"], itemFieldLabels: { title: "Platform", link_url: "Link URL" } },
      { key: "newsletter", label: "Newsletter — Section title", fields: [
        { name: "title", label: "Title of the newsletter band (e.g. Newsletter Subscription)", type: "text" },
      ] },
      { key: "newsletter_promo", label: "Newsletter — Left column: eyebrows & heading", fields: [
        { name: "subtitle", label: "First eyebrow (e.g. Keep Updated)", type: "text" },
        { name: "title", label: "Second eyebrow (e.g. Special Promotion)", type: "text" },
        { name: "body", label: "Main heading", type: "textarea" },
      ] },
      { key: "newsletter_reward", label: "Newsletter — Reward box", fields: [
        { name: "subtitle", label: "Box eyebrow (e.g. Exclusive Reward)", type: "text" },
        { name: "title", label: "Box text (both empty = no box)", type: "textarea" },
      ] },
      { key: "newsletter_steps", label: "Newsletter — How to participate", fields: [
        { name: "title", label: "Title (e.g. How to participate:)", type: "text" },
      ], hasItems: true, itemsLabel: "Steps", itemFields: ["title"], itemFieldLabels: { title: "Step" } },
      { key: "newsletter_terms", label: "Newsletter — Terms & Conditions", fields: [
        { name: "title", label: "Title (e.g. Terms & Conditions)", type: "text" },
      ], hasItems: true, itemsLabel: "Lines", itemFields: ["title"], itemFieldLabels: { title: "Line" } },
    ],
  },
  "global-header": {
    slug: "global-header",
    sections: [
      { key: "marquee", label: "Header Marquee", fields: [
        { name: "title", label: "Marquee Text (leave blank to hide completely)", type: "text" },
        { name: "subtitle", label: "Animation Mode", type: "select", options: [
          { value: "animated", label: "Animated (scrolling marquee)" },
          { value: "paused", label: "Paused (static, no motion)" },
          { value: "disabled", label: "Disabled (hidden)" },
        ] },
        { name: "image_url", label: "Link URL (optional click destination)", type: "text" },
      ] },
      // Language-independent: always saved in English (the website reads the
      // English value, and media_json.palette, for every language).
      { key: "theme", label: "Colour palette", fixedLang: "ENG", help: "Changes the colours of the whole Trips website (buttons, bars, tags, map dots, tabs). Save in English; it applies to every language.", fields: [
        { name: "title", label: "Colour palette", type: "select", jsonMirror: "palette", options: [
          { value: "classic", label: "Classic (current bright coral)" },
          { value: "soft", label: "Soft coral & sand" },
          { value: "terracotta", label: "Terracotta & slate" },
          { value: "stone", label: "Stone & brick" },
        ] },
      ] },
    ],
  },
  "global-footer": {
    slug: "global-footer",
    sections: [
      { key: "copyright", label: "Legal line — Copyright, licence & legal note", fields: [
        { name: "title", label: "Copyright text", type: "text", help: "Shown exactly as typed: “© 2027 …” always shows 2027. Write {year} to show the current year, e.g. “© {year} Artchitectours, All rights reserved”." },
        { name: "subtitle", label: "Licence label (e.g. Licensed Agency) — the number itself is set once in Site settings → Company & email settings → Licence number", type: "text" },
        { name: "body", label: "Legal note link text", type: "text" },
        { name: "image_url", label: "Legal note link URL (e.g. /legal-note)", type: "text", shared: true },
      ] },
      { key: "call_center", label: "Call Center", fields: [
        { name: "title", label: "Column title (e.g. Call Center)", type: "text" },
        { name: "body", label: "Opening hours", type: "text" },
      ], hasItems: true, itemsLabel: "Phone numbers", itemsHelp: "One row per number, in display order. The number and the WhatsApp choice are the same in every language; the label is translated.", sharedItemFields: ["link_url", "image_url"], itemFields: ["title", "link_url", "image_url"], itemFieldLabels: { title: "Label (e.g. Spain / Intl)", link_url: "Phone number (e.g. +34 935 196 690)", image_url: "Opens" }, itemFieldTypes: { image_url: "select" }, itemFieldOptions: { image_url: [
        { value: "", label: "Phone call" },
        { value: "whatsapp", label: "WhatsApp chat" },
      ] } },
      { key: "contact", label: "Contact & Inquiries", fields: [
        { name: "title", label: "Column title (e.g. Contact & Inquiries)", type: "text" },
        { name: "subtitle", label: "Email address (shown protected against spam robots)", type: "text", shared: true },
        { name: "body", label: "Contact form link text", type: "text" },
        { name: "image_url", label: "Contact form link URL (e.g. /contact)", type: "text", shared: true },
      ] },
      { key: "social", label: "Follow us", fields: [
        { name: "title", label: "Column title (e.g. Follow us)", type: "text" },
      ], hasItems: true, itemsLabel: "Social profiles", itemsHelp: "One row per profile, in display order. Untick “Show on the website” to hide a profile without deleting it.", sharedItemFields: ["link_url", "image_url"], itemFields: ["title", "link_url", "image_url"], itemFieldLabels: { title: "Name (for screen readers)", link_url: "Profile URL", image_url: "Platform (icon)" }, itemFieldTypes: { image_url: "socialPlatform" } },
      { key: "bottom_bar", label: "Bottom bar — More / Less info & legal note", fields: [
        { name: "title", label: "“More info” button text", type: "text" },
        { name: "subtitle", label: "“Less info” button text", type: "text" },
        { name: "body", label: "Legal note link text", type: "text" },
        { name: "image_url", label: "Legal note link URL (e.g. /legal-note)", type: "text", shared: true },
      ] },
    ],
  },
}

const TOURS_MARQUEE_FIELDS = [
  { name: "title", label: "Fallback text (used only when the phrase list below is empty — separate phrases with ·)", type: "text" },
  // Stored in the language-independent media_json, so it is the same in every
  // language (a text field would be machine-translated: "animated" → "animado").
  { name: "media_json", jsonKey: "mode", label: "Display (all languages)", type: "jsonSelect", options: [
    { value: "animated", label: "On — animated (scrolling)" },
    { value: "paused", label: "On — static (no motion)" },
    { value: "disabled", label: "Off (hidden)" },
  ] },
  { name: "image_url", label: "Link URL (optional — e.g. /contact or https://…)", type: "text" },
]

// City page template (client feedback 23/11 §9 + §12, follow-up 24/11 Part A,
// 04/12: website order, rich text, shared blocks, hero slideshow).
// One CMS page per Tours city: `destination-<public slug>` (the slug shown in
// /destinations/<slug>). Every section is edited per language (language picker
// above); a section with no text in a language is not shown in that language.
// City pages are NEVER machine translated (§3.1).
//
// The sections are listed in the order they appear on the website.
// `type: "richtext"` fields (and `itemFieldTypes: { body: "richtext" }`) store
// sanitised HTML — see sanitizeRichHtml's extended profile in
// src/features/my-trips/utils/richText.js. Rich text is opt-in per field: other
// CMS pages render plain text and would show the tags.
// Optional per-section display keys: `groupBefore` (heading above the card),
// `autoBefore` / `autoAfter` (note for a part of the page filled automatically).
const HIDE = { name: "media_json", label: "Visibility", type: "visibility", help: "Hides the whole section on the website without deleting its text." }
const RICH = "richtext"
const CITY_SHARED_FALLBACK_HELP = "Leave empty (no text / no rows) to show the shared block from City Pages → Shared blocks; anything entered here replaces it on this city only."
const CITY_PAGE_SECTIONS = [
  { key: "hero", label: "1 · Hero — photo slideshow and titles on the photo", help: "The large block at the top of the page. These are display titles; the page's H1 is in section 2.", fields: [
    { name: "media_json", jsonKey: "images", label: "Hero images (slideshow)", type: "imageList", help: "The first image is the main one (also used when the page is shared). Two or more images rotate automatically. Empty = the destination's cover image." },
    { name: "body", label: "Country label", type: "text", help: "Small line above the city name, e.g. \"Spain\" / \"España\". Empty = the destination's country in the page language." },
    { name: "title", label: "City name (large display text)", type: "text", help: "e.g. \"Barcelona\", \"Sevilla\", \"Londres\". Empty = the destination name." },
    { name: "subtitle", label: "Tagline", type: "text", help: "Short line under the city name, e.g. \"Benchmark Urbanism & Smart City\"." },
  ] },
  { key: "intro", label: "2 · H1 title + introduction (main city text)", help: "The page's only H1 and the main description of the city, with the \"Features of our tours\" panel (section 3) beside it.", fields: [
    { name: "title", label: "H1 title", type: "text", help: "Exactly as in the editorial document, e.g. \"Tours de Arquitectura en Sevilla\". Empty = \"Architecture tours in <city> with local architects\"." },
    { name: "body", label: "Introduction text", type: RICH },
  ] },
  { key: "features", label: "3 · Features of our tours (panel beside the introduction)", help: `Each row becomes a numbered tile with an icon. ${CITY_SHARED_FALLBACK_HELP}`, fields: [
    { name: "title", label: "Panel heading", type: "text", help: "e.g. \"Características de nuestros Tours\"." },
    { name: "body", label: "Note under the table (optional)", type: RICH, help: "e.g. \"Published route conditions.\"" },
    HIDE,
  ], hasItems: true, itemsLabel: "Feature rows", itemsHelp: "One row per characteristic (Guides, Privacy, Flexibility, Languages…). Add, delete and reorder freely.", itemFields: ["title", "body"], itemFieldLabels: { title: "Characteristic (e.g. Guías)", body: "Description" }, itemFieldTypes: { body: RICH } },
  { key: "audience", label: "4 · Who are these tours for?", help: "Collapsible block on the website (open on load when it is the first one).", fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"¿Para quién son estos Tours?\" / \"Who are these Tours for?\"" },
    { name: "body", label: "Text", type: RICH },
    HIDE,
  ] },
  { key: "unique", label: "5 · What makes them different?", help: CITY_SHARED_FALLBACK_HELP, fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"¿Qué los hace únicos?\" / \"What makes them different?\"" },
    { name: "body", label: "Text", type: RICH },
    HIDE,
  ], autoAfter: "The city's tours are listed here automatically (from Catalogue → Tours)." },
  { key: "which_tour", label: "6 · Which tour is right for you?", help: "Shown after the city's tours, which are listed automatically. To link a tour name to its page, select it and use the link button (e.g. /tour/<tour-slug>).", fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"¿Qué Tour por Barcelona es para ti?\"" },
    HIDE,
  ], hasItems: true, itemsLabel: "Options", itemsHelp: "One option per row. The lead-in is shown in bold before the text (optional).", itemFields: ["title", "body"], itemFieldLabels: { title: "Lead-in in bold (optional)", body: "Option text" }, itemFieldTypes: { body: RICH } },
  { key: "pros", label: "7a · Pros and cons — heading + Pros column", help: `Pros and cons are two separate lists, so they can have different lengths. ${CITY_SHARED_FALLBACK_HELP}`, fields: [
    { name: "title", label: "Section heading", type: "text", help: "e.g. \"Pros y contras de nuestros Tours\"." },
    { name: "subtitle", label: "Column label", type: "text", help: "e.g. \"Pros\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Pros (a check mark is added automatically)", itemFields: ["title"], itemFieldLabels: { title: "Pro" }, itemFieldTypes: { title: RICH } },
  { key: "cons", label: "7b · Pros and cons — Cons column", help: CITY_SHARED_FALLBACK_HELP, fields: [
    { name: "subtitle", label: "Column label", type: "text", help: "e.g. \"Contras\" / \"Cons\"." },
  ], hasItems: true, itemsLabel: "Cons (a cross mark is added automatically)", itemFields: ["title"], itemFieldLabels: { title: "Con" }, itemFieldTypes: { title: RICH } },
  { key: "tips", label: "8 · Tips for enjoying your tour", help: CITY_SHARED_FALLBACK_HELP, fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"Consejos para disfrutar de tu Tour\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Tips (numbered automatically)", itemFields: ["title", "body"], itemFieldLabels: { title: "Lead-in in bold, e.g. \"Define tus intereses:\"", body: "Tip text" }, itemFieldTypes: { body: RICH } },
  { key: "guides", label: "9 · Our guides", help: CITY_SHARED_FALLBACK_HELP, fields: [
    { name: "title", label: "Heading", type: "text" },
    { name: "body", label: "Text", type: RICH },
    HIDE,
  ] },
  { key: "resources", label: "10 · Recommended resources", help: "Books, websites, documentaries, places… each with an optional external link.", fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"Recursos recomendados\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Resources", itemsHelp: "One resource per row: its name, a short description and the link (optional).", itemFields: ["title", "body", "link_url"], itemFieldLabels: { title: "Resource name (e.g. Aalto University — Campus architecture)", body: "Description", link_url: "Link (https://…) — opens in a new tab" }, itemFieldTypes: { body: RICH } },
  { key: "faq", label: "11 · FAQ (optional — collapsed accordion)", fields: [
    { name: "title", label: "Heading", type: "text" },
    HIDE,
  ], hasItems: true, itemsLabel: "Questions", itemFields: ["title", "body"], itemFieldLabels: { title: "Question", body: "Answer" }, itemFieldTypes: { body: RICH } },
  { key: "gallery", label: "12 · Photo gallery (optional)", fields: [HIDE], hasItems: true, itemsLabel: "Photos (open enlarged on click)", itemFields: ["image_url", "title"], itemFieldLabels: { image_url: "Photo", title: "Caption / alt text" } },
  { key: "reviews", label: "13a · Client reviews", help: "Reviews from Content → Reviews whose tour or context is in this city (e.g. \"Architectural Tour Helsinki\") appear here automatically. Use the rows below only for extra reviews of this city. Only real reviews; the section is hidden while there are none. Enter each review in the language it was written in (it only shows in that language version).", fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"Reviews clientes\" / \"Client reviews\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Extra reviews for this city (carousel)", itemsHelp: "Quote, name + country and optional tour. To hide one review without deleting it, type hide in its last field.", itemFields: ["title", "subtitle", "body", "link_url"], itemFieldLabels: { title: "Quote (without quotation marks)", subtitle: "Name and country, e.g. \"James, from U.S.A.\"", body: "Tour (optional)", link_url: "Show/hide — leave empty to show, type hide to hide" } },
  { key: "review_widgets", label: "13b · Review widgets (Trustpilot / Google)", help: `Shown inside the reviews section. ${CITY_SHARED_FALLBACK_HELP}`, fields: [
    { name: "title", label: "Trustpilot Business Unit ID", type: "text", help: "From Trustpilot Business → Integrations → TrustBox (the data-businessunit-id value)." },
    { name: "subtitle", label: "Trustpilot template ID (optional)", type: "text", help: "The data-template-id of the chosen TrustBox; empty = carousel." },
    { name: "body", label: "Google reviews embed URL (https://…)", type: "text", help: "URL of the review widget to embed (shown in a frame)." },
  ] },
  { key: "related_posts", label: "14 · Related blog posts", help: "Posts tagged with this city in Content → Blog Posts appear automatically, and so do posts whose title names the city. The list below is optional: posts listed here are shown first. The section is hidden when there are no posts.", fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"Artículos del blog relacionados\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Pinned posts (optional)", itemFields: ["link_url", "title", "body"], itemFieldLabels: { link_url: "Post address, e.g. /blog/oodi-library-in-helsinki", title: "Post title (for your reference)", body: "Short description shown under the card" }, itemFieldTypes: { body: RICH } },
  { key: "cta", label: "15 · Closing call to action", help: "The heading and the \"Contact us\" button at the end of the page. The button opens the contact form with the city pre-filled.", fields: [
    { name: "title", label: "Heading (optional)", type: "text", help: "Empty = \"Plan my architecture tour in <city>\"." },
    { name: "subtitle", label: "Button label (optional)", type: "text", help: "Empty = \"Contact us\" in the page language." },
  ], autoAfter: "Other destinations are listed here automatically, at the end of the page." },
  // SEO (meta title / description / keywords) moved to the SEO card below the
  // page (SEO Management Phase 1); the old section's texts were imported.
  { key: "editor_notes", groupBefore: "Not shown on the page", label: "Editorial notes and sources (internal)", fields: [
    { name: "body", label: "Notes", type: "textarea", help: "Sources and notes from the editorial documents. Not published." },
  ] },
  { key: "blog_ideas", label: "Blog ideas (internal)", fields: [
    { name: "body", label: "Proposed future articles", type: "textarea", help: "One per line. These posts do not exist yet; they are never linked on the website." },
  ] },
]

// Blocks shared by every city page (page `city-pages-shared`), per language, in
// website order. A city shows its own section instead when it has text or rows.
const CITY_SHARED_HELP = "Used on every city page whose own section is empty."
const CITY_SHARED_SECTIONS = [
  { key: "features", label: "Features of our tours (panel beside the introduction)", help: CITY_SHARED_HELP, fields: [
    { name: "title", label: "Panel heading", type: "text", help: "e.g. \"Features of our tours\" / \"Características de nuestros Tours\"." },
    { name: "body", label: "Note under the table (optional)", type: RICH },
    HIDE,
  ], hasItems: true, itemsLabel: "Feature rows", itemsHelp: "One row per characteristic. Add, delete and reorder freely.", itemFields: ["title", "body"], itemFieldLabels: { title: "Characteristic", body: "Description" }, itemFieldTypes: { body: RICH } },
  { key: "unique", label: "What makes our tours different?", help: CITY_SHARED_HELP, fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"What makes our tours different?\"" },
    { name: "body", label: "Text", type: RICH },
    HIDE,
  ] },
  { key: "pros", label: "Pros and cons — heading + Pros column", help: CITY_SHARED_HELP, fields: [
    { name: "title", label: "Section heading", type: "text", help: "e.g. \"Pros and cons of our tours\"." },
    { name: "subtitle", label: "Column label", type: "text", help: "e.g. \"Pros\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Pros (a check mark is added automatically)", itemFields: ["title"], itemFieldLabels: { title: "Pro" }, itemFieldTypes: { title: RICH } },
  { key: "cons", label: "Pros and cons — Cons column", help: CITY_SHARED_HELP, fields: [
    { name: "subtitle", label: "Column label", type: "text", help: "e.g. \"Cons\"." },
  ], hasItems: true, itemsLabel: "Cons (a cross mark is added automatically)", itemFields: ["title"], itemFieldLabels: { title: "Con" }, itemFieldTypes: { title: RICH } },
  { key: "tips", label: "Tips for enjoying your tour", help: CITY_SHARED_HELP, fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"Tips for enjoying your tour\"." },
    HIDE,
  ], hasItems: true, itemsLabel: "Tips (numbered automatically)", itemFields: ["title", "body"], itemFieldLabels: { title: "Lead-in in bold (optional)", body: "Tip text" }, itemFieldTypes: { body: RICH } },
  { key: "guides", label: "Our guides", help: CITY_SHARED_HELP, fields: [
    { name: "title", label: "Heading", type: "text", help: "e.g. \"Our guides\" / \"Nuestros guías\"." },
    { name: "body", label: "Text", type: RICH },
    HIDE,
  ] },
  { key: "review_widgets", label: "Review widgets (Trustpilot / Google)", help: `Shown inside the client reviews section. ${CITY_SHARED_HELP}`, fields: [
    { name: "title", label: "Trustpilot Business Unit ID", type: "text", help: "From Trustpilot Business → Integrations → TrustBox (the data-businessunit-id value)." },
    { name: "subtitle", label: "Trustpilot template ID (optional)", type: "text", help: "The data-template-id of the chosen TrustBox; empty = carousel." },
    { name: "body", label: "Google reviews embed URL (https://…)", type: "text", help: "URL of the review widget to embed (shown in a frame)." },
  ] },
]

/** Same rule as the website (architectural-canvas src/lib/destinations/slug.ts). */
function publicCitySlug(dest, tourDestinations) {
  const slugify = (v) => String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
  const base = slugify(dest.name)
  if (!base) return dest.slug
  const sameName = tourDestinations.filter(d => slugify(d.name) === base).length
  const takenAsDbSlug = tourDestinations.some(d => d.slug === base && d.id !== dest.id)
  return sameName === 1 && (base === dest.slug || !takenAsDbSlug) ? base : dest.slug
}

// Client feedback 04/12: the backend converts iPhone (HEVC/.mov) videos to a
// web-playable MP4; a long video finishes converting after the upload returns.
const VIDEO_CONVERTING_TOAST =
  "Video uploaded and saved. It is being converted so every browser can play it — the site shows it within a few minutes."

const TOURS_PAGE_CONFIGS = {
  home: {
    slug: "home",
    sections: [
      { key: "header_marquee", label: "Top Header Marquee (strip at the top of every page)", fields: TOURS_MARQUEE_FIELDS, hasItems: true, itemsLabel: "Marquee phrases (one per row, edit per language)", itemFields: ["title"], itemFieldLabels: { title: "Phrase" } },
      { key: "marquee", label: "Homepage Marquee (strip under the hero videos)", fields: TOURS_MARQUEE_FIELDS, hasItems: true, itemsLabel: "Marquee phrases (one per row, edit per language)", itemFields: ["title"], itemFieldLabels: { title: "Phrase" } },
      { key: "hero", label: "Hero", fields: [
        { name: "title", label: "Headline (use line breaks for multiple lines)", type: "textarea" },
        { name: "subtitle", label: "Subheadline", type: "textarea" },
      ] },
      { key: "hero_videos", label: "Hero Background Videos", fields: [
        { name: "image_url", label: "Hero Video 1", type: "video" },
        { name: "title", label: "Hero Video 2", type: "video" },
        { name: "subtitle", label: "Hero Video 3", type: "video" },
      ] },
      { key: "events", label: "Events Row", fields: [
        { name: "image_url", label: "Events Row Image", type: "image" },
        { name: "body", label: "Events Row Description", type: "textarea" },
      ] },
      { key: "tours", label: "Tours Row", fields: [
        { name: "image_url", label: "Tours Row Image", type: "image" },
        { name: "body", label: "Tours Row Description", type: "textarea" },
      ] },
      { key: "trips", label: "Trips Row", fields: [
        { name: "image_url", label: "Trips Row Image", type: "image" },
        { name: "body", label: "Trips Row Description", type: "textarea" },
      ] },
      { key: "reviews_row", label: "Review Row", fields: [
        { name: "image_url", label: "Review Row Image", type: "image" },
        { name: "title", label: "Review 1 Content", type: "textarea" },
        { name: "subtitle", label: "Review 2 Content", type: "textarea" },
      ] },
      { key: "instagram", label: "Instagram Row", fields: [
        { name: "image_url", label: "Instagram Image", type: "image" },
      ] },
      { key: "blog", label: "Blog Row", fields: [
        { name: "image_url", label: "Blog Row Image", type: "image" },
        { name: "title", label: "Blog 1 Title", type: "textarea" },
        { name: "subtitle", label: "Blog 2 Title", type: "textarea" },
      ] },
      { key: "faq", label: "FAQ Section", fields: [
        { name: "title", label: "FAQ Section Heading (e.g. \"Frequently Asked Questions\")", type: "text" },
      ], hasItems: true, itemsLabel: "FAQs", itemFields: ["title", "body"], itemFieldLabels: { title: "Question", body: "Answer (Paragraph/Text)" } },
    ],
  },
  tours: {
    slug: "tours",
    sections: [
      { key: "hero", label: "Hero Page Header", fields: [
        { name: "title", label: "Page Title", type: "text" },
        { name: "body", label: "Page Intro Description", type: "textarea" },
      ] },
      { key: "tailor_made", label: "Tailor Made Tours Bento Box", fields: [
        { name: "title", label: "Badge text", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
      { key: "packages", label: "Tour Packages Bento Box", fields: [
        { name: "title", label: "Badge text", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
      { key: "workshops", label: "Workshops Bento Box", fields: [
        { name: "title", label: "Badge text", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
      { key: "talks", label: "Talks Bento Box", fields: [
        { name: "title", label: "Badge text", type: "text" },
        { name: "body", label: "Description", type: "textarea" },
      ] },
    ],
  },
  contact: {
    slug: "contact",
    sections: [
      { key: "hero", label: "Hero / Header", fields: [
        { name: "title", label: "Headline (use line breaks for multiple lines)", type: "textarea" },
        { name: "body", label: "Introduction Text", type: "textarea" },
      ] },
      { key: "exclusive_box", label: "Exclusive & Private Box", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "contact_info", label: "Contact Info", fields: [
        { name: "title", label: "Email", type: "text" },
        { name: "subtitle", label: "Skype", type: "text" },
        { name: "body", label: "Business Hours", type: "text" },
      ], hasItems: true, itemsLabel: "Phone Numbers", itemFields: ["title", "body", "link_url"], itemFieldLabels: { title: "Country", body: "Phone Number", link_url: "Phone Link (e.g. tel:+34935196690)" } },
    ],
  },
  about: {
    slug: "about",
    sections: [
      { key: "hero", label: "Hero / Header", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. ABOUT US)", type: "text" },
        { name: "title", label: "Headline", type: "textarea" },
        { name: "body", label: "Intro Text", type: "textarea" },
      ] },
      { key: "explain", label: "Heading and Content", fields: [
        { name: "title", label: "Heading", type: "textarea" },
        { name: "body", label: "Content Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "mission", label: "Our Mission Section", fields: [
        { name: "title", label: "Heading (e.g. OUR MISSION)", type: "text" },
      ], hasItems: true, itemsLabel: "Mission Items", itemFields: ["title"], itemFieldLabels: { title: "Mission Bullet Text" } },
      { key: "gallery", label: "Four Image Uploads", fields: [], hasItems: true, itemsLabel: "Images", itemFields: ["image_url"] },
    ],
  },
  "tailor-made": {
    slug: "tailor-made",
    sections: [
      { key: "section1", label: "Section 1: Explain Us", fields: [
        { name: "image_url", label: "Image 1", type: "image" },
        { name: "body", label: "Content (blank line between paragraphs)", type: "textarea" },
      ] },
      { key: "section2", label: "Section 2: Our Tours & Agency", fields: [
        { name: "image_url", label: "Image 2", type: "image" },
        { name: "body", label: "Content (blank line between paragraphs)", type: "textarea" },
      ] },
      { key: "section3", label: "Section 3: Architecture Competitions", fields: [
        { name: "image_url", label: "Image 3", type: "image" },
        { name: "title", label: "Section 3 Heading", type: "text" },
        { name: "body", label: "Section 3 Content", type: "textarea" },
      ] },
      { key: "section4", label: "Section 4: Why Choose Us", fields: [
        { name: "image_url", label: "Image 4", type: "image" },
        { name: "title", label: "Section 4 Heading", type: "text" },
      ], hasItems: true, itemsLabel: "Reasons List", itemFields: ["title"], itemFieldLabels: { title: "Reason" } },
    ],
  },
  workshops: {
    slug: "workshops",
    sections: [
      { key: "section1", label: "Section 1: Explain Us", fields: [
        { name: "image_url", label: "Image 1", type: "image" },
        { name: "body", label: "Content (blank line between paragraphs)", type: "textarea" },
      ] },
      { key: "section2", label: "Section 2: Teamwork & Daily Life", fields: [
        { name: "image_url", label: "Image 2", type: "image" },
        { name: "body", label: "Content (blank line between paragraphs)", type: "textarea" },
      ] },
      { key: "testimonial", label: "Testimonial", fields: [
        { name: "body", label: "Testimonial Quote", type: "textarea" },
        { name: "title", label: "Testimonial Author", type: "text" },
      ] },
    ],
  },
  talks: {
    slug: "talks",
    sections: [
      { key: "section1", label: "Section 1: Explain Us", fields: [
        { name: "image_url", label: "Image 1", type: "image" },
        { name: "body", label: "Content (blank line between paragraphs)", type: "textarea" },
      ] },
      { key: "section2", label: "Section 2: Seminar & Studio Rooms", fields: [
        { name: "image_url", label: "Image 2", type: "image" },
        { name: "body", label: "Content (blank line between paragraphs)", type: "textarea" },
      ] },
      { key: "testimonial1", label: "Testimonial 1", fields: [
        { name: "body", label: "Testimonial Quote", type: "textarea" },
        { name: "title", label: "Testimonial Author", type: "text" },
      ] },
      { key: "testimonial2", label: "Testimonial 2", fields: [
        { name: "body", label: "Testimonial Quote", type: "textarea" },
        { name: "title", label: "Testimonial Author", type: "text" },
      ] },
    ],
  },
  csr: {
    slug: "csr",
    sections: [
      { key: "intro", label: "Intro", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Paragraph", type: "textarea" },
      ] },
      { key: "principles", label: "Principles Tiles", fields: [], hasItems: true, itemsLabel: "Principle Tiles", itemFields: ["title", "body"], itemFieldLabels: { title: "Title", body: "Body Content" } },
      { key: "unicef_main", label: "UNICEF Main Content", fields: [
        { name: "image_url", label: "Main UNICEF Photo (Vertical)", type: "image" },
        { name: "title", label: "Left Content Column", type: "textarea" },
        { name: "subtitle", label: "Right Content Column", type: "textarea" },
        { name: "body", label: "Photo Caption", type: "text" },
      ] },
      { key: "unicef_photos", label: "UNICEF Bottom Photos", fields: [
        { name: "image_url", label: "Bottom Photo 1", type: "image" },
        { name: "title", label: "Bottom Photo 2", type: "image" },
      ] },
      { key: "unicef_stat1", label: "UNICEF Stat 1", fields: [
        { name: "title", label: "Value (e.g. 28.5M)", type: "text" },
        { name: "subtitle", label: "Label (e.g. Children reached since 2005)", type: "text" },
      ] },
      { key: "unicef_stat2", label: "UNICEF Stat 2", fields: [
        { name: "title", label: "Value (e.g. 13)", type: "text" },
        { name: "subtitle", label: "Label (e.g. African countries...)", type: "text" },
      ] },
      { key: "co2_main", label: "CO2 Footprint Main", fields: [
        { name: "image_url", label: "CO2 Footprint Image", type: "image" },
        { name: "body", label: "CO2 Footprint Content", type: "textarea" },
      ] },
      { key: "co2_table", label: "CO2 Offset Table", fields: [], hasItems: true, itemsLabel: "Table Rows", itemFields: ["title", "subtitle", "body"], itemFieldLabels: { title: "Trip", subtitle: "Days", body: "CO₂ Offset" } },
      { key: "co2_projects", label: "CO2 Projects Supported", fields: [], hasItems: true, itemsLabel: "Project Images", itemFields: ["image_url"] },
    ],
  },
  events: {
    slug: "events",
    sections: [
      { key: "intro", label: "Intro", fields: [
        { name: "body", label: "Paragraphs (blank line between each)", type: "textarea" },
      ] },
      { key: "timeline", label: "Timeline Categories", fields: [], hasItems: true, itemsLabel: "Timeline Categories", itemFields: ["title", "body"], itemFieldLabels: { title: "Category Title", body: "Description (paragraphs split by blank line)" } },
    ],
  },
  "tour-packages": {
    slug: "tour-packages",
    sections: [
      { key: "intro", label: "Intro", fields: [
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Paragraph", type: "textarea" },
      ] },
    ],
  },
  "tours-display": {
    slug: "tours-display",
    sections: [
      { key: "hero", label: "Catalogue Page Header", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. Catalogue)", type: "text" },
        { name: "title", label: "Page Title (e.g. All Architecture Tours)", type: "text" },
        { name: "body", label: "Intro Description", type: "textarea" },
      ] },
    ],
  },
  destinations: {
    slug: "destinations",
    sections: [
      { key: "hero", label: "Destinations Page Header", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. · DESTINATIONS)", type: "text" },
        { name: "title", label: "Page Title", type: "text" },
        { name: "body", label: "Intro Paragraph", type: "textarea" },
      ] },
    ],
  },
  blog: {
    slug: "blog",
    sections: [
      { key: "hero", label: "Blog Listing Header", fields: [
        { name: "title", label: "Page Title (e.g. BLOG ·)", type: "text" },
        { name: "body", label: "Intro Description", type: "textarea" },
      ] },
    ],
  },
  reviews: {
    slug: "reviews",
    sections: [
      { key: "hero", label: "Reviews Header and Intro", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. · Reviews)", type: "text" },
        { name: "title", label: "Page Title (e.g. What our travellers say)", type: "text" },
        { name: "body", label: "Intro Description", type: "textarea" },
      ] },
    ],
  },
  newsletter: {
    slug: "newsletter",
    sections: [
      { key: "hero", label: "Newsletter Header and Intro", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. · Newsletter)", type: "text" },
        { name: "title", label: "Heading", type: "text" },
        { name: "body", label: "Intro Description", type: "textarea" },
      ] },
    ],
  },
  "legal-note": {
    slug: "legal-note",
    sections: [
      { key: "hero", label: "Legal Note Header Banner", fields: [
        { name: "subtitle", label: "Eyebrow (e.g. Official Information)", type: "text" },
        { name: "title", label: "Header Title", type: "text" },
        { name: "body", label: "Intro Paragraph", type: "textarea" },
      ] },
    ],
  },
  "global-footer": {
    slug: "global-footer",
    sections: [
      { key: "copyright", label: "Copyright", fields: [{ name: "title", label: "Copyright Text", type: "text" }] },
    ],
  },
}

// ─── Design tokens (copied/adapted from AccountPage.jsx) ──
const C = {
  primary: "#2563EB", primaryHover: "#1D4ED8",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#22C55E", greenBg: "#DCFCE7", greenText: "#166534",
  red: "#EF4444", redBg: "#FEE2E2", redText: "#991B1B",
  yellow: "#F59E0B", yellowBg: "#FEF9C3", yellowText: "#78350F",
}

const s = {
  card:     { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "32px", marginBottom: 24 },
  cardFlat: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" },
  pageTitle:    { fontSize: "1.35rem", fontWeight: 700, color: C.dark,  margin: "0 0 4px",  fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem",  color: C.muted, margin: "0 0 32px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 8, fontFamily: "inherit" },
  input: { width: "100%", height: 42, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "14px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  btnPrimary: { height: 42, padding: "0 20px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost:   { height: 36, padding: "0 18px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnIcon: { background: "none", border: "none", cursor: "pointer", padding: "6px", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: C.subtle },
  checkboxRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 20 },
  toast: (ok) => ({ position: "fixed", bottom: 24, right: 24, zIndex: 9999, background: ok ? C.green : C.red, color: "#fff", padding: "12px 20px", borderRadius: 10, fontWeight: 600, fontSize: "0.875rem", fontFamily: "inherit", boxShadow: "0 4px 20px rgba(0,0,0,0.18)", display: "flex", alignItems: "center", gap: 8 }),
}

// ─── Icons ──────────────────────────────────────────────
const Ico = {
  check: (col = C.green) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
  x: (col = C.subtle) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  plus: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
}

// ─── Shared local components (pattern copied from AccountPage.jsx) ──
function Toast({ msg, ok, onClose }) {
  useEffect(() => { if (msg) { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) } }, [msg, onClose])
  if (!msg) return null
  return <div style={s.toast(ok)}>{ok ? Ico.check("#fff") : Ico.x("#fff")}{msg}</div>
}

function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, ok = true) => setToast({ msg, ok }), [])
  return [toast, show, () => setToast(null)]
}

function Badge({ label, color = "gray" }) {
  const map = { gray: [C.bg, C.mid], green: [C.greenBg, C.greenText], red: [C.redBg, C.redText], yellow: [C.yellowBg, C.yellowText], blue: ["#E0F2FE", "#075985"], purple: ["#EDE9FE", "#6D28D9"] }
  const [bg, col] = map[color] || map.gray
  return <span style={{ background: bg, color: col, padding: "3px 10px", borderRadius: 20, fontSize: "0.76rem", fontWeight: 600, fontFamily: "inherit", textTransform: "capitalize", whiteSpace: "nowrap" }}>{label}</span>
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
      <div><h1 style={s.pageTitle}>{title}</h1>{subtitle && <p style={s.pageSubtitle}>{subtitle}</p>}</div>
      {action && <div style={{ flexShrink: 0, marginTop: 2 }}>{action}</div>}
    </div>
  )
}

function Modal({ show, onClose, title, children, footer }) {
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 560, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.2)" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff" }}>
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button onClick={onClose} aria-label="Close" style={s.btnIcon}><X size={18} /></button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
        {footer && <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, justifyContent: "flex-end" }}>{footer}</div>}
      </div>
    </div>
  )
}

function EmptyState({ icon: Icon, title, subtitle }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 24px" }}>
      {Icon && <div style={{ display: "flex", justifyContent: "center", marginBottom: 12, color: C.subtle }}><Icon size={36} strokeWidth={1.5} /></div>}
      <div style={{ fontWeight: 600, color: C.mid, marginBottom: 6, fontSize: "0.95rem", fontFamily: "inherit" }}>{title}</div>
      {subtitle && <div style={{ fontSize: "0.83rem", color: C.subtle, fontFamily: "inherit" }}>{subtitle}</div>}
    </div>
  )
}

function Field({ label, children, top = false }) {
  return (
    <div style={{ display: "flex", alignItems: top ? "flex-start" : "center", marginBottom: 20 }}>
      <label style={{ width: 160, flexShrink: 0, fontSize: "0.75rem", fontWeight: 600, color: C.mid, fontFamily: "inherit", margin: 0, paddingTop: top ? 8 : 0 }}>
        {label}
      </label>
      <div style={{ flex: 1, position: "relative" }}>
        {children}
      </div>
    </div>
  )
}

function fmtDate(d) {
  if (!d) return "—"
  return formatDate(d, "—")
}

// ─── Hero media editor (Trips home hero: image(s) / video(s) + destination links) ──
const HERO_MEDIA_MODES = [
  { code: "image",  label: "One Image (1080px)" },
  { code: "images", label: "Three Images (Split)" },
  { code: "video",  label: "One Video" },
  { code: "videos", label: "Three Videos (Split)" },
]

function parseHeroMedia(value) {
  try {
    const raw = JSON.parse(value || "{}")
    const mode = ["image", "images", "video", "videos"].includes(raw.mode) ? raw.mode : "image"
    const items = Array.isArray(raw.items) ? raw.items.map(u => (typeof u === "string" ? u : "")) : []
    const links = Array.isArray(raw.links) ? raw.links.map(u => (typeof u === "string" ? u : "")) : []
    return { mode, items, links }
  } catch {
    return { mode: "image", items: [], links: [] }
  }
}

function HeroMediaEditor({ value, module, onChange, uploadingSlot, onUploadFile, onClearSlot }) {
  const { mode, items, links } = parseHeroMedia(value)
  const slotCount = (mode === "videos" || mode === "images") ? 3 : 1
  const isVideo = mode === "video" || mode === "videos"

  const setMode = (nextMode) => {
    if (nextMode === mode) return
    const wasVideo = mode === "video" || mode === "videos"
    const willBeVideo = nextMode === "video" || nextMode === "videos"
    const keep = wasVideo === willBeVideo
    onChange(JSON.stringify({
      mode: nextMode,
      items: keep ? items : [],
      links: keep ? links : []
    }))
  }

  const updateLink = (slot, linkUrl) => {
    const nextLinks = [...links]
    while (nextLinks.length <= slot) nextLinks.push("")
    nextLinks[slot] = linkUrl
    onChange(JSON.stringify({ mode, items, links: nextLinks }))
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
        {HERO_MEDIA_MODES.map(m => (
          <button
            key={m.code}
            type="button"
            onClick={() => setMode(m.code)}
            style={{
              padding: "6px 14px", fontSize: "0.75rem", fontWeight: 700, borderRadius: 6,
              border: "none", cursor: "pointer", transition: "background 0.2s, color 0.2s",
              background: mode === m.code ? C.primary : "#e5e5ea",
              color: mode === m.code ? "#ffffff" : "#48484a",
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div style={{ fontSize: "0.72rem", color: C.subtle, marginBottom: 14 }}>
        {mode === "image"  && "One image shown full-bleed behind the hero heading. Recommended width 1080px."}
        {mode === "images" && "Three images displayed side-by-side (split hero). Each slot can have an individual click destination link."}
        {mode === "video"  && "Plays muted & looped, full-bleed behind the hero heading. MP4/WEBM/MOV."}
        {mode === "videos" && "Three videos shown side-by-side (split hero). Each plays muted & looped with optional click destination link."}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: slotCount === 3 ? "1fr 1fr 1fr" : "1fr", gap: 12 }}>
        {Array.from({ length: slotCount }).map((_, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {slotCount === 3 && (
              <div style={{ fontSize: "0.7rem", fontWeight: 700, color: C.mid }}>
                {isVideo ? `Video ${i + 1}` : `Image ${i + 1}`}
              </div>
            )}
            <ImageDropzone
              value={items[i] || ""}
              module={module}
              isVideo={isVideo}
              uploading={uploadingSlot === i}
              onChange={(val) => {
                if (val instanceof File) {
                  onUploadFile(i, val, mode, items, links)
                } else {
                  onClearSlot(i, mode, items, links)
                }
              }}
              label={isVideo ? `Hero Video ${i + 1}` : `Hero Image ${slotCount === 3 ? i + 1 : ""}`}
            />
            <div>
              <label style={{ fontSize: "0.7rem", color: C.subtle, fontWeight: 600, display: "block", marginBottom: 2 }}>
                Media Click Link (Optional URL or page path)
              </label>
              <input
                type="text"
                value={links[i] || ""}
                placeholder="e.g. /trips or https://..."
                onChange={(e) => updateLink(i, e.target.value)}
                style={{ ...s.input, fontSize: "0.75rem", padding: "6px 8px" }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function parseHeroStyling(value) {
  try {
    const raw = JSON.parse(value || "{}")
    return {
      fontSize: raw.fontSize || "50px",
      fontWeight: raw.fontWeight || "800",
      fontStyle: raw.fontStyle || "normal",
      textTransform: raw.textTransform || "uppercase",
      textAlign: raw.textAlign || "center",
      textColor: raw.textColor || "#ffffff",
      fontFamily: raw.fontFamily || "sans-serif",
      subtitleSize: raw.subtitleSize || "16px",
      subtitleColor: raw.subtitleColor || "#f4f4f5",
      ctaText: raw.ctaText || "",
      ctaLink: raw.ctaLink || "",
    }
  } catch {
    return {
      fontSize: "50px",
      fontWeight: "800",
      fontStyle: "normal",
      textTransform: "uppercase",
      textAlign: "center",
      textColor: "#ffffff",
      fontFamily: "sans-serif",
      subtitleSize: "16px",
      subtitleColor: "#f4f4f5",
      ctaText: "",
      ctaLink: "",
    }
  }
}

function HeroStylingEditor({ value, onChange, previewHeading, previewSubtitle }) {
  const styling = parseHeroStyling(value)

  const update = (patch) => {
    const next = { ...styling, ...patch }
    onChange(JSON.stringify(next))
  }

  return (
    <div style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, padding: 14 }}>
      {/* Live Preview Box */}
      <div style={{
        background: "#18181b",
        borderRadius: 6,
        padding: "24px 16px",
        marginBottom: 16,
        textAlign: styling.textAlign,
        color: styling.textColor,
        boxShadow: "inset 0 2px 4px rgba(0,0,0,0.3)"
      }}>
        <div style={{
          fontSize: styling.fontSize,
          fontWeight: styling.fontWeight,
          fontStyle: styling.fontStyle,
          textTransform: styling.textTransform,
          lineHeight: 1.15,
          letterSpacing: "-0.02em",
          marginBottom: 8,
          textShadow: "0 2px 8px rgba(0,0,0,0.8)"
        }}>
          {previewHeading || "EXPLORE THE CLASSICS AND THE NEWEST IN ARCHITECTURE"}
        </div>
        {previewSubtitle && (
          <div style={{
            fontSize: styling.subtitleSize,
            color: styling.subtitleColor,
            fontWeight: 500,
            textShadow: "0 1px 4px rgba(0,0,0,0.8)"
          }}>
            {previewSubtitle}
          </div>
        )}
        {styling.ctaText && (
          <div style={{ marginTop: 14 }}>
            <span style={{
              display: "inline-block",
              background: "#e0593c",
              color: "#ffffff",
              padding: "8px 18px",
              borderRadius: 4,
              fontSize: "0.8rem",
              fontWeight: 700,
              textTransform: "uppercase"
            }}>
              {styling.ctaText} →
            </span>
          </div>
        )}
      </div>

      {/* Formatting Controls Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Font Size
          </label>
          <select
            value={styling.fontSize}
            onChange={(e) => update({ fontSize: e.target.value })}
            style={{ ...s.input, width: "100%", cursor: "pointer" }}
          >
            <option value="28px">Small (28px)</option>
            <option value="36px">Medium (36px)</option>
            <option value="42px">Large (42px)</option>
            <option value="50px">Extra Large (50px - Default)</option>
            <option value="60px">Huge (60px)</option>
            <option value="72px">Giant (72px)</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Typography / Weight
          </label>
          <select
            value={styling.fontWeight}
            onChange={(e) => update({ fontWeight: e.target.value })}
            style={{ ...s.input, width: "100%", cursor: "pointer" }}
          >
            <option value="400">Regular (400)</option>
            <option value="500">Medium (500)</option>
            <option value="600">Semi-Bold (600)</option>
            <option value="700">Bold (700)</option>
            <option value="800">Extra Bold (800 - Default)</option>
            <option value="900">Black (900)</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Font Style
          </label>
          <select
            value={styling.fontStyle}
            onChange={(e) => update({ fontStyle: e.target.value })}
            style={{ ...s.input, width: "100%", cursor: "pointer" }}
          >
            <option value="normal">Normal</option>
            <option value="italic">Italic</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Text Transform
          </label>
          <select
            value={styling.textTransform}
            onChange={(e) => update({ textTransform: e.target.value })}
            style={{ ...s.input, width: "100%", cursor: "pointer" }}
          >
            <option value="uppercase">UPPERCASE (Default)</option>
            <option value="capitalize">Capitalize Each Word</option>
            <option value="none">As Typed (Standard)</option>
            <option value="lowercase">lowercase</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Alignment
          </label>
          <select
            value={styling.textAlign}
            onChange={(e) => update({ textAlign: e.target.value })}
            style={{ ...s.input, width: "100%", cursor: "pointer" }}
          >
            <option value="center">Center (Default)</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Text Color
          </label>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="color"
              value={styling.textColor.startsWith("#") ? styling.textColor : "#ffffff"}
              onChange={(e) => update({ textColor: e.target.value })}
              style={{ width: 34, height: 34, padding: 0, border: "1px solid #d1d5db", borderRadius: 4, cursor: "pointer" }}
            />
            <input
              type="text"
              value={styling.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              style={{ ...s.input, flex: 1, textTransform: "uppercase" }}
            />
          </div>
        </div>
      </div>

      {/* Hero CTA Button & Link */}
      <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #e5e7eb", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Hero Overlay Button Text (Optional)
          </label>
          <input
            type="text"
            value={styling.ctaText}
            placeholder="e.g. Explore Scheduled Trips"
            onChange={(e) => update({ ctaText: e.target.value })}
            style={{ ...s.input, width: "100%" }}
          />
        </div>
        <div>
          <label style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, display: "block", marginBottom: 4 }}>
            Hero Overlay Button Link URL (Optional)
          </label>
          <input
            type="text"
            value={styling.ctaLink}
            placeholder="e.g. /trips or /destinations"
            onChange={(e) => update({ ctaLink: e.target.value })}
            style={{ ...s.input, width: "100%" }}
          />
        </div>
      </div>
    </div>
  )
}

const DEFAULT_MAP_COLORS = {
  scheduleTrip: "#f05d3b",
  finish: "#737373",
  otherTrips: "#2563eb",
  customizeBook: "#059669"
}

function parseMapColors(raw) {
  if (!raw) return { ...DEFAULT_MAP_COLORS }
  try {
    const p = typeof raw === "string" ? JSON.parse(raw) : raw
    if (p && typeof p === "object") {
      return {
        scheduleTrip: p.scheduleTrip || p.open || DEFAULT_MAP_COLORS.scheduleTrip,
        finish: p.finish || p.completed || DEFAULT_MAP_COLORS.finish,
        otherTrips: p.otherTrips || p.catalog || DEFAULT_MAP_COLORS.otherTrips,
        customizeBook: p.customizeBook || p.customize || DEFAULT_MAP_COLORS.customizeBook,
      }
    }
  } catch {}
  return { ...DEFAULT_MAP_COLORS }
}

function MapColorsEditor({ value, onChange }) {
  const colors = parseMapColors(value)
  const [previewFilter, setPreviewFilter] = useState("scheduleTrip")

  const updateColor = (key, hex) => {
    const next = { ...colors, [key]: hex }
    onChange(JSON.stringify(next))
  }

  const resetAll = () => {
    onChange(JSON.stringify(DEFAULT_MAP_COLORS))
  }

  const items = [
    {
      key: "scheduleTrip",
      label: "Schedule Trip",
      badge: "Open Departures",
      desc: "Accent color for scheduled & open trips",
      defaultColor: "#f05d3b",
      swatches: ["#f05d3b", "#ea580c", "#e11d48", "#d97706", "#c026d3", "#f43f5e"]
    },
    {
      key: "finish",
      label: "Finish",
      badge: "Past Trips",
      desc: "Color for completed / past trips",
      defaultColor: "#737373",
      swatches: ["#737373", "#525252", "#475569", "#64748b", "#3f3f46", "#1f2937"]
    },
    {
      key: "otherTrips",
      label: "Other Trips",
      badge: "Catalog / On Request",
      desc: "Color for catalog & request-based trips",
      defaultColor: "#2563eb",
      swatches: ["#2563eb", "#0284c7", "#3b82f6", "#1d4ed8", "#6366f1", "#0891b2"]
    },
    {
      key: "customizeBook",
      label: "Customize & Book",
      badge: "Make Your Own Trip",
      desc: "Color for customizer / MYOT routes",
      defaultColor: "#059669",
      swatches: ["#059669", "#10b981", "#16a34a", "#0d9488", "#047857", "#15803d"]
    }
  ]

  return (
    <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 20, marginTop: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: "1px solid #f1f5f9", paddingBottom: 12 }}>
        <div>
          <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#1e293b" }}>
            Button & Map Dot Color Customizer
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: 2 }}>
            Customize the colors for the 4 trip category buttons in the filter bar and their corresponding pins on the interactive world map.
          </div>
        </div>
        <button
          type="button"
          onClick={resetAll}
          style={{
            fontSize: "0.72rem",
            fontWeight: 600,
            padding: "5px 12px",
            borderRadius: 6,
            border: "1px solid #cbd5e1",
            background: "#f8fafc",
            color: "#475569",
            cursor: "pointer",
            transition: "all 0.15s"
          }}
          title="Reset all colors to default theme"
        >
          Reset to Defaults
        </button>
      </div>

      {/* Grid of 4 Color Controls */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, marginBottom: 20 }}>
        {items.map(it => {
          const val = colors[it.key] || it.defaultColor
          return (
            <div
              key={it.key}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0f172a" }}>{it.label}</span>
                <span style={{ fontSize: "0.68rem", fontWeight: 600, background: "#e2e8f0", color: "#475569", padding: "2px 7px", borderRadius: 4 }}>
                  {it.badge}
                </span>
              </div>
              <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{it.desc}</div>

              {/* Color Picker + Hex Input */}
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ position: "relative", width: 38, height: 38, borderRadius: 8, overflow: "hidden", border: "1.5px solid #cbd5e1", flexShrink: 0 }}>
                  <input
                    type="color"
                    value={val}
                    onChange={(e) => updateColor(it.key, e.target.value)}
                    style={{
                      position: "absolute",
                      top: -6,
                      left: -6,
                      width: 50,
                      height: 50,
                      border: "none",
                      cursor: "pointer",
                      padding: 0
                    }}
                  />
                </div>
                <input
                  type="text"
                  maxLength={7}
                  value={val}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v.startsWith("#") || v === "") updateColor(it.key, v)
                    else updateColor(it.key, "#" + v)
                  }}
                  style={{
                    height: 38,
                    padding: "0 10px",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    fontFamily: "monospace",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#0f172a",
                    width: 100
                  }}
                />
                <button
                  type="button"
                  onClick={() => updateColor(it.key, it.defaultColor)}
                  style={{
                    marginLeft: "auto",
                    background: "transparent",
                    border: "none",
                    color: "#94a3b8",
                    fontSize: "0.7rem",
                    cursor: "pointer",
                    textDecoration: "underline"
                  }}
                >
                  Default
                </button>
              </div>

              {/* Palette Swatches */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, paddingTop: 4 }}>
                <span style={{ fontSize: "0.68rem", color: "#94a3b8", marginRight: 2 }}>Presets:</span>
                {it.swatches.map(hex => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateColor(it.key, hex)}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      backgroundColor: hex,
                      border: val.toLowerCase() === hex.toLowerCase() ? "2px solid #0f172a" : "1.5px solid rgba(0,0,0,0.15)",
                      cursor: "pointer",
                      padding: 0,
                      transform: val.toLowerCase() === hex.toLowerCase() ? "scale(1.2)" : "scale(1)",
                      transition: "all 0.15s"
                    }}
                    title={hex}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Interactive Live Preview */}
      <div style={{ background: "#faf8f5", border: "1px solid #dcd7ce", borderRadius: 8, padding: 16 }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span>Live Preview: Toolbar Buttons & Map Pin Dots</span>
          <span style={{ fontSize: "0.68rem", fontWeight: 500, textTransform: "none", color: "#94a3b8" }}>Click a button to toggle active state</span>
        </div>

        {/* Buttons Preview Row */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          {[
            { key: "scheduleTrip", label: "Schedule Trip", count: 3 },
            { key: "finish", label: "Finish", count: 12 },
            { key: "otherTrips", label: "Other Trips", count: 8 },
            { key: "customizeBook", label: "Customize & Book", count: 2 },
          ].map(btn => {
            const isActive = previewFilter === btn.key
            const col = colors[btn.key] || DEFAULT_MAP_COLORS[btn.key]
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => setPreviewFilter(btn.key)}
                style={{
                  padding: "6px 14px",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  borderRadius: 4,
                  border: `1.5px solid ${col}`,
                  backgroundColor: isActive ? col : "#ffffff",
                  color: isActive ? "#ffffff" : col,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  transition: "all 0.15s",
                  boxShadow: isActive ? "0 2px 4px rgba(0,0,0,0.1)" : "none"
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: col,
                    display: "inline-block"
                  }}
                />
                {btn.label} ({btn.count})
              </button>
            )
          })}
        </div>

        {/* World Map Pin Simulation Preview */}
        <div style={{
          position: "relative",
          height: 110,
          background: "radial-gradient(circle, #f1ece4 10%, #faf8f5 10%)",
          backgroundSize: "16px 16px",
          border: "1px dashed #cbd5e1",
          borderRadius: 6,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          padding: "0 20px"
        }}>
          {[
            { key: "scheduleTrip", city: "Venice", label: "Schedule Trip" },
            { key: "finish", city: "Tokyo", label: "Finish" },
            { key: "otherTrips", city: "Copacabana", label: "Other Trips" },
            { key: "customizeBook", city: "Firminy", label: "Customize & Book" },
          ].map(pin => {
            const col = colors[pin.key] || DEFAULT_MAP_COLORS[pin.key]
            const isHovered = previewFilter === pin.key
            return (
              <div
                key={pin.key}
                onClick={() => setPreviewFilter(pin.key)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  cursor: "pointer",
                  gap: 6,
                  transition: "all 0.2s"
                }}
              >
                <div style={{ position: "relative", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {/* Radar pulse ring */}
                  <span
                    style={{
                      position: "absolute",
                      width: isHovered ? 32 : 24,
                      height: isHovered ? 32 : 24,
                      borderRadius: "50%",
                      backgroundColor: col,
                      opacity: isHovered ? 0.45 : 0.25,
                      transition: "all 0.2s"
                    }}
                  />
                  {/* Central Status Pin Dot */}
                  <span
                    style={{
                      position: "relative",
                      width: isHovered ? 16 : 13,
                      height: isHovered ? 16 : 13,
                      borderRadius: "50%",
                      backgroundColor: col,
                      boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                      border: "2px solid #ffffff",
                      transition: "all 0.2s"
                    }}
                  />
                </div>
                <div style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  background: isHovered ? "#0f172a" : "#e2e8f0",
                  color: isHovered ? "#ffffff" : "#475569",
                  padding: "2px 8px",
                  borderRadius: 4,
                  transition: "all 0.15s"
                }}>
                  {pin.city}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  PAGES (generic page/section content — Trips & Tours websites)
// ════════════════════════════════════════

function ClubLivePreview({ sectionForms, itemForms, selectedLang, items = [] }) {
  const hero = sectionForms.hero || {}
  const heroCta = sectionForms.hero_cta || {}
  const privileges = sectionForms.privileges || {}

  const heroImage = hero.image_url || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1920&q=80"
  const heroTitle = hero.title || "Architecture Trips CLUB"
  const heroSubtitle = hero.subtitle || hero.body || "An exclusive private collective connecting architects, urbanists, and discerning cultural travellers with access to private masterpieces worldwide."
  const heroBadge = (hero.body && hero.subtitle ? hero.body : hero.subtitle) || "Private Members Collective"
  const heroBtn1 = heroCta.title || "Apply for Membership"
  const heroBtn2 = heroCta.body || "Member Privileges"

  const privEyebrow = privileges.subtitle || "Privileges & Benefits"
  const privTitle = privileges.title || "Why Join the Club"
  const privIntro = privileges.body || "Designed for architects, designers, collectors, and travellers who view cities not as tourist itineraries, but as living masterworks of human genius."

  const displayItems = items.map((it, idx) => {
    const f = itemForms[it.id] || {}
    return {
      num: f.subtitle || it.subtitle || `0${idx + 1}`,
      title: f.title || it.title || `Privilege 0${idx + 1}`,
      body: f.body || it.body || "",
      icon: f.image_url || it.image_url || "Building2",
      // #3 (05/12): optional picture on top of the card (item link_url).
      picture: (f.link_url !== undefined ? f.link_url : it.link_url) || ""
    }
  })
  // "Passport" benefit (section passport_benefit): always shown last on the
  // website (default texts when empty) — included with the Club membership,
  // its button opens the membership form (client 02/12 §1.3).
  const passport = sectionForms.passport_benefit || {}
  displayItems.push({
    num: passport.subtitle || `0${displayItems.length + 1}`,
    title: passport.title || "Your Artchitectours Passport",
    body: passport.body || "As a club member, you'll receive your own Passport. Each time you travel with us, you can collect a new stamp in your Passport and unlock discounts on future trips.",
    icon: passport.image_url || "Stamp",
    passport: true,
  })

  const previewUrls = {
    ENG: { label: "English App", url: "http://localhost:8080/club", prod: "https://artchitectours-grid-journey.vercel.app/club" },
    ESP: { label: "Spanish App", url: "http://localhost:8081/club", prod: "https://att-spanish.vercel.app/club" },
    FRA: { label: "French App", url: "http://localhost:8082/club", prod: "https://att-french.vercel.app/club" }
  }

  const activeTarget = previewUrls[selectedLang] || previewUrls.ENG

  return (
    <div style={{ background: "#ffffff", border: "1px solid #e5e5ea", borderRadius: 10, padding: 18, marginBottom: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0f0f2", paddingBottom: 12, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#1c1c1e", textTransform: "uppercase", letterSpacing: "0.04em", display: "flex", alignItems: "center", gap: 6 }}>
            <span>Live Interactive Preview</span>
            <span style={{ fontSize: "0.68rem", fontWeight: 700, padding: "2px 8px", borderRadius: 12, background: "#eef6ff", color: "#1d5bb9" }}>
              {selectedLang}
            </span>
          </div>
          <div style={{ fontSize: "0.72rem", color: "#8e8e93", marginTop: 2 }}>
            Real-time visual preview reflecting current field edits before saving
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <a
            href={activeTarget.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "5px 12px",
              borderRadius: 6,
              background: "#1c1c1e",
              color: "#ffffff",
              fontSize: "0.74rem",
              fontWeight: 600,
              textDecoration: "none"
            }}
          >
            <span>Open Local {activeTarget.label}</span>
            <ExternalLink size={12} />
          </a>
          <a
            href={activeTarget.prod}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "5px 12px",
              borderRadius: 6,
              background: "#f2f2f7",
              color: "#1c1c1e",
              fontSize: "0.74rem",
              fontWeight: 600,
              textDecoration: "none",
              border: "1px solid #e5e5ea"
            }}
          >
            <span>Production Link</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      <div style={{
        position: "relative",
        background: "#18181b",
        color: "#ffffff",
        borderRadius: 8,
        overflow: "hidden",
        padding: "36px 24px",
        textAlign: "center",
        minHeight: 220,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16
      }}>
        {heroImage && (
          <img
            src={heroImage}
            alt={heroTitle}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.35
            }}
          />
        )}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 100%)" }} />

        <div style={{ position: "relative", zIndex: 1, maxWidth: 640 }}>
          <div style={{
            display: "inline-block",
            padding: "3px 12px",
            borderRadius: 16,
            background: "rgba(240, 93, 59, 0.2)",
            border: "1px solid rgba(240, 93, 59, 0.4)",
            color: "#f05d3b",
            fontSize: "0.68rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            marginBottom: 12
          }}>
            {heroBadge}
          </div>

          <h2 style={{
            fontSize: "1.65rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "-0.02em",
            margin: "0 0 10px 0",
            lineHeight: 1.1,
            color: "#ffffff"
          }}>
            {heroTitle}
          </h2>

          <p style={{ fontSize: "0.82rem", color: "#e5e7eb", margin: "0 0 18px 0", lineHeight: 1.5 }}>
            {heroSubtitle}
          </p>

          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <span style={{
              padding: "7px 18px",
              background: "#f05d3b",
              color: "#ffffff",
              fontSize: "0.72rem",
              fontWeight: 800,
              textTransform: "uppercase",
              borderRadius: 3,
              letterSpacing: "0.05em"
            }}>
              {heroBtn1}
            </span>
            <span style={{
              padding: "7px 18px",
              background: "rgba(255,255,255,0.12)",
              color: "#ffffff",
              fontSize: "0.72rem",
              fontWeight: 800,
              textTransform: "uppercase",
              borderRadius: 3,
              border: "1px solid rgba(255,255,255,0.2)",
              letterSpacing: "0.05em"
            }}>
              {heroBtn2}
            </span>
          </div>
        </div>
      </div>

      <div style={{ background: "#fbfaf8", border: "1px solid #eae6de", borderRadius: 8, padding: 16 }}>
        <div style={{ textAlign: "center", maxWidth: 500, margin: "0 auto 16px auto" }}>
          <div style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", color: "#f05d3b" }}>
            {privEyebrow}
          </div>
          <div style={{ fontSize: "1.15rem", fontWeight: 800, textTransform: "uppercase", color: "#1c1c1e", margin: "4px 0 6px 0" }}>
            {privTitle}
          </div>
          <div style={{ fontSize: "0.75rem", color: "#545458", lineHeight: 1.4 }}>
            {privIntro}
          </div>
        </div>

        {displayItems.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            {displayItems.map((card, idx) => (
              <div key={idx} style={{ background: "#ffffff", border: "1px solid #e5e5ea", borderRadius: 6, padding: 12, overflow: "hidden" }}>
                {card.picture && (
                  <div style={{ margin: "-12px -12px 10px", aspectRatio: "16 / 10", background: "#f2f2f7", overflow: "hidden" }}>
                    <img src={card.picture} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </div>
                )}
                <div style={{ fontSize: "0.65rem", fontWeight: 800, color: "#f05d3b", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                  <IconGlyph value={card.icon} size={16} color="#f05d3b" />
                  <span>{card.num}{card.passport ? " · Included with membership → membership form" : ""}</span>
                </div>
                <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#1c1c1e", marginBottom: 4, textTransform: "uppercase" }}>
                  {card.title}
                </div>
                <div style={{ fontSize: "0.7rem", color: "#636366", lineHeight: 1.4 }}>
                  {card.body}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", fontSize: "0.74rem", color: "#8e8e93", padding: "10px 0" }}>
            4 Default Member Privileges will be rendered (Private Curated Access, Architect-Led Salons, Priority Booking, Biennale VIP).
          </div>
        )}
      </div>
    </div>
  )
}

// ─── City page editor helpers (client feedback 04/12) ───────────────────────

// Rich text field of the CMS (opt-in per field: `type: "richtext"`, or
// `itemFieldTypes: { body: "richtext" }`). Legacy plain/markdown-ish values
// load as HTML; the editor emits HTML cleaned to the website's contract.
function CmsRichTextField({ value, onChange, placeholder, ariaLabel, compact = false }) {
  const html = useMemo(() => toRichEditorHtml(value), [value])
  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden", background: C.white }}>
      <RichTextEditor
        extended
        compact={compact}
        value={html}
        onChange={onChange}
        placeholder={placeholder}
        ariaLabel={ariaLabel}
      />
    </div>
  )
}

// Ordered list of images (hero slideshow): thumbnails, add (several files at
// once, or drop them here), remove, move left/right. The parent saves each
// change immediately.
function ImageListEditor({ images, busy, fromLegacy, onAdd, onRemove, onMove }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const addFiles = (fileList) => {
    const files = Array.from(fileList || []).filter(file => /^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name))
    if (files.length) onAdd(files)
  }
  return (
    <div
      onDragOver={e => { e.preventDefault(); if (!busy) setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={e => { e.preventDefault(); setDragOver(false); if (!busy) addFiles(e.dataTransfer?.files) }}
      style={{ border: `1px dashed ${dragOver ? C.primary : C.border}`, background: dragOver ? "#EFF6FF" : C.white, borderRadius: 8, padding: 12 }}
    >
      {images.length === 0 ? (
        <div style={{ fontSize: "0.75rem", color: C.subtle, padding: "6px 2px 2px" }}>No images yet — the website shows the destination's cover image.</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 10 }}>
          {images.map((url, idx) => (
            <div key={`${idx}:${url}`} style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden", background: C.white }}>
              <div style={{ position: "relative", aspectRatio: "4 / 3", background: C.bg }}>
                <img src={url} alt={`Hero image ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                <span style={{ position: "absolute", top: 6, left: 6, background: idx === 0 ? C.primary : "rgba(17,24,39,0.72)", color: "#fff", fontSize: "0.64rem", fontWeight: 700, padding: "2px 8px", borderRadius: 10 }}>
                  {idx === 0 ? "1 · Main" : idx + 1}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 4px" }}>
                <div style={{ display: "flex" }}>
                  <button type="button" onClick={() => onMove(idx, -1)} disabled={busy || idx === 0} title="Move left" aria-label={`Move image ${idx + 1} left`} style={{ ...s.btnIcon, opacity: busy || idx === 0 ? 0.35 : 1 }}><ArrowLeft size={14} /></button>
                  <button type="button" onClick={() => onMove(idx, 1)} disabled={busy || idx === images.length - 1} title="Move right" aria-label={`Move image ${idx + 1} right`} style={{ ...s.btnIcon, opacity: busy || idx === images.length - 1 ? 0.35 : 1 }}><ArrowRight size={14} /></button>
                </div>
                <button type="button" onClick={() => onRemove(idx)} disabled={busy} title="Remove from the slideshow" aria-label={`Remove image ${idx + 1}`} style={{ ...s.btnIcon, color: C.red }}><X size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {fromLegacy && (
        <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 8 }}>This is the hero image saved before the slideshow existed. Add more images to make a slideshow.</div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
        <input ref={inputRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={e => { const files = e.target.files; addFiles(files); e.target.value = "" }} />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} style={{ ...s.btnGhost, height: 32, display: "inline-flex", alignItems: "center", gap: 6 }}>
          <ImagePlus size={14} /> {busy ? "Saving…" : "Add images"}
        </button>
        <span style={{ fontSize: "0.7rem", color: C.subtle }}>JPG, PNG or WEBP (max 20MB each) · select or drop several at once · saved immediately</span>
      </div>
    </div>
  )
}

// Images of an `imageList` field: media_json[jsonKey], else the section's
// legacy image_url as the only slide.
function imageListOf(form, f) {
  const raw = parseJsonObject(form?.media_json)[f.jsonKey || "images"]
  const list = Array.isArray(raw) ? raw.filter(u => typeof u === "string" && u.trim()) : []
  if (list.length) return { images: list, fromLegacy: false }
  return form?.image_url ? { images: [form.image_url], fromLegacy: true } : { images: [], fromLegacy: false }
}

// Collapsed/expanded section cards, remembered per CMS page.
function readCollapseMap(storageKey) {
  try {
    const v = JSON.parse(localStorage.getItem(storageKey) || "null")
    return v && typeof v === "object" && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

// A part of the website page that is filled automatically (no fields).
function AutoPartNote({ text }) {
  return (
    <div style={{ border: `1px dashed ${C.border}`, borderRadius: 8, padding: "8px 14px", margin: "-4px 0 14px", fontSize: "0.74rem", color: C.muted, background: "transparent" }}>
      ↳ {text}
    </div>
  )
}

// Form values of a Tours destination (same shape as CataloguePage
// destinationToForm — the payload of toursApi.updateDestination).
const cityToForm = (d) => ({
  name: d?.name || "",
  country: d?.country || "",
  region: d?.region || "",
  description: d?.description || "",
  cover_image: d?.cover_image || "",
  is_featured: !!d?.is_featured,
  destination_type: d?.destination_type || "tours",
})

const sortCities = (list) => list.slice().sort((a, b) => (a.country || "").localeCompare(b.country || "") || (a.name || "").localeCompare(b.name || ""))

// #19 (05/12): the destination record of the selected city, edited next to
// its page texts — name, country, region, cover image, Featured.
function CityDetailsCard({ city, cities, onSaved, showToast }) {
  const [form, setForm] = useState(() => cityToForm(city))
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  // Keyed by city id (remounts on another city), so no reset effect: a cover
  // upload or a save updates `city` without losing unsaved edits here.

  const saved = cityToForm(city)
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)
  const currentSlug = publicCitySlug(city, cities)
  const renamedSlug = form.name.trim() && form.name.trim() !== saved.name
    ? publicCitySlug({ ...city, name: form.name.trim() }, cities.map(c => (c.id === city.id ? { ...c, name: form.name.trim() } : c)))
    : currentSlug
  const urlChanges = renamedSlug !== currentSlug

  const handleSave = () => {
    if (!form.name.trim() || !form.country.trim()) {
      showToast("Name and Country are required", false)
      return
    }
    if (urlChanges && !window.confirm(`Renaming changes the city page URL from /destinations/${currentSlug} to /destinations/${renamedSlug}. The page texts below are stored under the current URL and will not show on the new one. Rename anyway?`)) return
    setSaving(true)
    const payload = { ...form, name: form.name.trim(), country: form.country.trim(), region: form.region.trim() }
    toursApi.updateDestination(city.id, payload)
      .then(res => { onSaved({ ...city, ...payload, ...(res || {}) }); showToast("City details saved") })
      .catch(e => showToast(e.message || "Save failed", false))
      .finally(() => setSaving(false))
  }

  // The cover image saves on upload (only that field, so other unsaved edits stay unsaved).
  const handleCover = (file) => {
    setUploading(true)
    const run = file instanceof File
      ? uploadsApi.upload(file).then(res => {
          if (!res?.url) throw new Error("Upload failed")
          return toursApi.updateDestination(city.id, { cover_image: res.url }).then(r => ({ url: res.url, rec: r }))
        })
      : toursApi.updateDestination(city.id, { cover_image: "" }).then(r => ({ url: "", rec: r }))
    run
      .then(({ url, rec }) => {
        setForm(p => ({ ...p, cover_image: url }))
        onSaved({ ...city, ...(rec || {}), cover_image: url })
        showToast(url ? "Cover image uploaded and saved" : "Cover image removed")
      })
      .catch(e => showToast(e.message || "Upload failed", false))
      .finally(() => setUploading(false))
  }

  return (
    <div style={{ ...s.card, marginBottom: 20 }} data-testid="city-details-card">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: "0.92rem", color: C.dark }}>City details</div>
          <div style={{ fontSize: "0.74rem", color: C.subtle, marginTop: 2 }}>The destination itself: used by this page, the Tours destinations list, filters and the home page. Same in every language.</div>
        </div>
        {dirty && <Badge label="Unsaved" color="yellow" />}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        <label style={{ margin: 0 }}>
          <span style={s.label}>City name *</span>
          <input type="text" style={s.input} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Barcelona" />
        </label>
        <label style={{ margin: 0 }}>
          <span style={s.label}>Country *</span>
          <input type="text" style={s.input} value={form.country} onChange={e => setForm(p => ({ ...p, country: e.target.value }))} placeholder="e.g. Spain" />
        </label>
        <label style={{ margin: 0 }}>
          <span style={s.label}>Region / Continent</span>
          <input type="text" style={s.input} value={form.region} onChange={e => setForm(p => ({ ...p, region: e.target.value }))} placeholder="e.g. Europe" />
        </label>
      </div>
      {urlChanges && (
        <div style={{ marginTop: 10, fontSize: "0.74rem", color: "#875f10", background: "#fbf7ee", border: "1px solid #fae6b8", borderRadius: 6, padding: "6px 10px", lineHeight: 1.45 }}>
          The page URL is made from the name: renaming moves it from /destinations/{currentSlug} to /destinations/{renamedSlug}, and the texts below (saved under the current URL) would no longer show. Only fix the spelling of a city without texts yet.
        </div>
      )}
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16, fontSize: "0.83rem", fontWeight: 600, color: C.mid, cursor: "pointer" }}>
        <input type="checkbox" checked={form.is_featured} onChange={e => setForm(p => ({ ...p, is_featured: e.target.checked }))} />
        {form.destination_type === "both" ? "Featured (shared record: applies to both websites)" : "Featured on the Tours website"}
      </label>
      <div style={{ marginTop: 16 }}>
        <span style={s.label}>Cover image</span>
        <div style={{ maxWidth: 460 }}>
          <ImageDropzone value={form.cover_image} module="tours" compact uploading={uploading} label="City cover image" onChange={handleCover} />
        </div>
        <div style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 4 }}>Saved as soon as it is uploaded. Shown on the destination cards (and as the page hero when the hero below has no images).</div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 16 }}>
        {dirty && <button type="button" onClick={() => setForm(saved)} style={s.btnGhost}>Discard changes</button>}
        <button type="button" onClick={handleSave} disabled={saving || !dirty} style={{ ...s.btnPrimary, opacity: saving || !dirty ? 0.6 : 1 }}>
          {saving ? "Saving…" : "Save city details"}
        </button>
      </div>
    </div>
  )
}

function CityPagesContent() {
  const [cities, setCities] = useState([])
  const [selectedId, setSelectedId] = useState(() => {
    try { return localStorage.getItem("artch.city_page") || "" } catch { return "" }
  })
  const [loading, setLoading] = useState(true)
  const [toast, showToast, closeToast] = useToast()
  const [newCity, setNewCity] = useState(null) // { name, country, region } while the dialog is open
  const [creatingCity, setCreatingCity] = useState(false)

  useEffect(() => {
    toursApi.listDestinations()
      .then(list => setCities(sortCities((list || [])
        .filter(d => d.slug && (d.destination_type === "tours" || d.destination_type === "both" || !d.destination_type)))))
      .catch(() => setCities([]))
      .finally(() => setLoading(false))
  }, [])

  const selectCity = (id) => {
    setSelectedId(id)
    try { localStorage.setItem("artch.city_page", id) } catch { /* storage blocked */ }
  }

  const selected = cities.find(c => String(c.id) === String(selectedId)) || null
  const slug = selected ? publicCitySlug(selected, cities) : null
  const siteOrigin = (import.meta.env.VITE_TOURS_SITE_URL || "https://architectural-canvas-three.vercel.app").replace(/\/$/, "")

  const handleCitySaved = (updated) => {
    setCities(prev => sortCities(prev.map(c => (c.id === updated.id ? { ...c, ...updated } : c))))
  }

  const handleCreateCity = () => {
    const name = String(newCity?.name || "").trim()
    const country = String(newCity?.country || "").trim()
    if (!name || !country) { showToast("Name and Country are required", false); return }
    if (cities.some(c => (c.name || "").trim().toLowerCase() === name.toLowerCase() && (c.country || "").trim().toLowerCase() === country.toLowerCase())) {
      showToast(`${name} (${country}) already exists — select it in the list`, false)
      return
    }
    setCreatingCity(true)
    toursApi.createDestination({ name, country, region: String(newCity?.region || "").trim(), description: "", cover_image: "", is_featured: false, destination_type: "tours" })
      .then(created => {
        if (!created?.id) throw new Error("The city could not be created")
        setCities(prev => sortCities([...prev.filter(c => c.id !== created.id), created]))
        selectCity(String(created.id))
        setNewCity(null)
        showToast(`${created.name} created — add its cover image and page texts below`)
      })
      .catch(e => showToast(e.message || "The city could not be created", false))
      .finally(() => setCreatingCity(false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="City Pages"
        subtitle="Everything about the city pages of the Tours website in one place: the city itself (name, country, cover image, Featured) and its page texts, which take precedence over the old destination description. Choose a city — or create one — then edit its sections in the order they appear on the page, per language. Text fields have a formatting toolbar (bold, italic, underline, strikethrough, UPPERCASE, alignment, lists, links)."
      />
      <details style={{ ...s.card, padding: "18px 24px", marginBottom: 20, borderLeft: `4px solid ${C.primary}` }}>
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: "0.88rem", color: C.dark }}>
          Shared blocks — used on every city page
          <span style={{ display: "block", fontWeight: 400, fontSize: "0.76rem", color: C.muted, marginTop: 4, lineHeight: 1.45 }}>
            Features of our tours, What makes our tours different, Pros and cons, Tips, Our guides and the review widgets: written once here, shown on every city page whose own section is empty.
          </span>
        </summary>
        <div style={{ marginTop: 16 }}>
          <GenericPageContent
            module="tours"
            pageKey="city:shared"
            pageLabel="City pages — shared blocks"
            configOverride={{ slug: "city-pages-shared", sections: CITY_SHARED_SECTIONS }}
          />
        </div>
      </details>
      <div style={{ ...s.card, marginBottom: 20 }}>
        <label style={s.label} htmlFor="city-pages-select">City</label>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <select
            id="city-pages-select"
            value={selectedId}
            onChange={e => selectCity(e.target.value)}
            style={{ ...s.input, cursor: "pointer", flex: 1 }}
            disabled={loading}
          >
            <option value="">{loading ? "Loading cities…" : "— Select a city —"}</option>
            {cities.map(c => <option key={c.id} value={c.id}>{c.country} → {c.name}</option>)}
          </select>
          <button type="button" onClick={() => setNewCity({ name: "", country: "", region: "" })} disabled={loading} style={{ ...s.btnGhost, height: 42, display: "inline-flex", alignItems: "center", gap: 6 }}>
            {Ico.plus()} New city
          </button>
        </div>
        {selected && (
          <p style={{ fontSize: "0.78rem", color: C.subtle, margin: "10px 0 0" }}>
            Page: <a href={`${siteOrigin}/destinations/${slug}`} target="_blank" rel="noreferrer">/destinations/{slug}</a>
            {" · "}Edit the city details just below, then the page texts.
          </p>
        )}
      </div>
      {selected && (
        <CityDetailsCard
          key={selected.id}
          city={selected}
          cities={cities}
          onSaved={handleCitySaved}
          showToast={showToast}
        />
      )}
      {selected && (
        <GenericPageContent
          key={slug}
          module="tours"
          pageKey={`city:${slug}`}
          pageLabel={`City page — ${selected.name}`}
          configOverride={{ slug: `destination-${slug}`, sections: CITY_PAGE_SECTIONS }}
        />
      )}
      <Modal
        show={!!newCity}
        onClose={() => { if (!creatingCity) setNewCity(null) }}
        title="New city (Tours website)"
        footer={(
          <>
            <button type="button" onClick={() => setNewCity(null)} disabled={creatingCity} style={s.btnGhost}>Cancel</button>
            <button type="button" onClick={handleCreateCity} disabled={creatingCity} style={s.btnPrimary}>{creatingCity ? "Creating…" : "Create city"}</button>
          </>
        )}
      >
        <div style={{ display: "grid", gap: 14 }}>
          <label style={{ margin: 0 }}>
            <span style={s.label}>City name *</span>
            <input type="text" autoFocus style={s.input} value={newCity?.name || ""} onChange={e => setNewCity(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Porto" />
          </label>
          <label style={{ margin: 0 }}>
            <span style={s.label}>Country *</span>
            <input type="text" style={s.input} value={newCity?.country || ""} onChange={e => setNewCity(p => ({ ...p, country: e.target.value }))} placeholder="e.g. Portugal" />
          </label>
          <label style={{ margin: 0 }}>
            <span style={s.label}>Region / Continent</span>
            <input type="text" style={s.input} value={newCity?.region || ""} onChange={e => setNewCity(p => ({ ...p, region: e.target.value }))} placeholder="e.g. Europe" />
          </label>
          <div style={{ fontSize: "0.74rem", color: C.subtle, lineHeight: 1.45 }}>
            Created as a Tours website destination (not featured). Its page URL is made from the name. After creating it, add the cover image and the page texts here.
          </div>
        </div>
      </Modal>
    </div>
  )
}

function parseJsonObject(raw) {
  try {
    const v = raw ? JSON.parse(raw) : {}
    return v && typeof v === "object" && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

// Current value of a section `select` field: the language-independent
// media_json copy first (jsonMirror), then the text column if it is one of the
// options, else the first option.
function selectValue(f, form) {
  const options = f.options || []
  const valid = (v) => options.some(opt => opt.value === v)
  if (f.jsonMirror) {
    const mirrored = parseJsonObject(form.media_json)[f.jsonMirror]
    if (valid(mirrored)) return mirrored
  }
  if (valid(form[f.name])) return form[f.name]
  return options[0]?.value ?? ""
}

const itemLabelStyle = { display: "block", fontSize: "0.68rem", fontWeight: 600, color: C.muted, margin: "0 0 3px", fontFamily: "inherit" }

const CMS_LANG_NAMES = { ENG: "English", ESP: "Spanish", FRA: "French", PORT: "Portuguese", CAT: "Catalan" }
const FALLBACK_TEXT_FIELDS = ["title", "subtitle", "body"]
const englishHint = (text) => {
  // Rich text values are HTML: show their text only.
  const v = String(text || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
  return v.length > 220 ? `${v.slice(0, 220)}…` : v
}
const fallbackHintStyle = { fontSize: "0.7rem", color: "#875f10", marginTop: 4, lineHeight: 1.4 }

function GenericPageContent({ module, pageKey, pageLabel, configOverride, intro }) {
  const { t } = useLanguage()
  const admin = isAdmin()
  const api = module === "trips" ? cmsPagesApi : toursCmsPagesApi
  const config = configOverride || (module === "trips" ? TRIPS_PAGE_CONFIGS : TOURS_PAGE_CONFIGS)[pageKey]
  const isCityPage = /^(destination-|city-pages-shared$)/.test(String(config?.slug || ""))
  // SEO card (SEO Management Phase 1): Trips and Tours page editors, and the
  // Tours city pages (/destinations/<slug>). Not the shared city blocks.
  const cityKey = String(pageKey || "").startsWith("city:") ? String(pageKey).slice(5) : null
  const seoPath = cityKey
    ? `/destinations/${cityKey}`
    : configOverride
      ? null
      : ((module === "trips" ? TRIPS_SEO_PATHS : TOURS_SEO_PATHS)[pageKey] || null)

  const [selectedLang, setSelectedLang] = useState("ENG")
  const [page, setPage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sectionForms, setSectionForms] = useState({})
  const [itemForms, setItemForms] = useState({})
  const [savingKey, setSavingKey] = useState(null)
  const [savingItemId, setSavingItemId] = useState(null)
  const [addingItemKey, setAddingItemKey] = useState(null)
  const [uploadingKey, setUploadingKey] = useState(null)
  const [uploadingItemId, setUploadingItemId] = useState(null)
  // Item whose picture (itemFieldTypes.link_url "image") is uploading.
  const [uploadingPictureId, setUploadingPictureId] = useState(null)
  // Which hero-media slot (0-2) is mid-upload, keyed by section — `${sectionKey}:${slot}`
  const [uploadingHeroSlot, setUploadingHeroSlot] = useState(null)
  // "Choose from trip photos" target: { sectionKey, itemId } | null
  const [photoPickerFor, setPhotoPickerFor] = useState(null)
  // City pages (§3.1, audit 30/11 A6): a section/item with no text of its own in
  // the selected language comes back with the English text and is_fallback.
  // Its text fields are shown EMPTY with the English text as a hint, and only
  // the fields the editor actually typed are saved — so saving a language never
  // writes the English text into it. Keys: `s:<section_key>` / `i:<item id>`.
  const [fallbackText, setFallbackText] = useState({})
  const [touched, setTouched] = useState({})
  const [toast, showToast, closeToast] = useToast()
  // Latest section forms for async callbacks (image uploads finish later).
  const sectionFormsRef = useRef(sectionForms)
  useEffect(() => { sectionFormsRef.current = sectionForms }, [sectionForms])

  // Collapsible section cards (client feedback 04/12), remembered per page in
  // localStorage (`artch.cms_collapsed.<page slug>` → { [sectionKey]: bool }).
  // City pages start with every section collapsed; other pages expanded.
  // Collapsing only hides the card body: typed text stays in sectionForms/itemForms.
  const collapseStorageKey = `artch.cms_collapsed.${config?.slug || pageKey}`
  const [collapseMaps, setCollapseMaps] = useState({})
  const storedCollapseMap = useMemo(() => readCollapseMap(collapseStorageKey), [collapseStorageKey])
  const collapseMap = collapseMaps[collapseStorageKey] || storedCollapseMap
  const isCollapsed = (key) => (Object.prototype.hasOwnProperty.call(collapseMap, key) ? !!collapseMap[key] : isCityPage)
  const writeCollapseMap = (next) => {
    setCollapseMaps(p => ({ ...p, [collapseStorageKey]: next }))
    try { localStorage.setItem(collapseStorageKey, JSON.stringify(next)) } catch { /* storage blocked — state only */ }
  }
  const toggleSection = (key) => writeCollapseMap({ ...collapseMap, [key]: !isCollapsed(key) })
  const setAllCollapsed = (value) => writeCollapseMap(Object.fromEntries((config?.sections || []).map(cs => [cs.key, value])))

  // Reset language selection when module switches to prevent cross-module leaks
  useEffect(() => {
    setSelectedLang("ENG")
  }, [module])

  const load = useCallback(() => {
    setLoading(true)
    api.getPage(config.slug, selectedLang)
      .then(full => {
        setPage(full)
        const forms = {}
        const iForms = {}
        const fallbacks = {}
        for (const sec of full.sections || []) {
          // Back-compat: a hero seeded before the media picker has only `image_url`.
          // Surface it in the new editor as a single-image config so it's visible/editable.
          // Only for sections edited with the hero media picker: elsewhere media_json
          // holds other settings (visibility, marquee mode, city hero slideshow…)
          // that this rewrite would drop on the next save.
          let mediaJson = sec.media_json
          const usesHeroMedia = (config.sections || []).some(cs => cs.key === sec.section_key && cs.fields.some(f => f.type === "heroMedia"))
          const isHeroSection = sec.section_key === "hero" || sec.section_key === "architecture_trips_club"
          if (usesHeroMedia && mediaJson && isHeroSection) {
            try {
              const parsed = JSON.parse(mediaJson)
              const hasItems = Array.isArray(parsed.items) && parsed.items.some(u => typeof u === "string" && u.trim().length > 0)
              if (!hasItems && sec.image_url) {
                mediaJson = JSON.stringify({ mode: "image", items: [sec.image_url] })
              }
            } catch {
              if (sec.image_url) {
                mediaJson = JSON.stringify({ mode: "image", items: [sec.image_url] })
              }
            }
          } else if (usesHeroMedia && sec.image_url) {
            mediaJson = JSON.stringify({ mode: "image", items: [sec.image_url] })
          }

          let bodyVal = sec.body || ""
          if (sec.section_key === "architecture_trips_club" && bodyVal.startsWith("{")) {
            try {
              const parsed = JSON.parse(bodyVal)
              bodyVal = parsed.buttonText || bodyVal
            } catch {}
          }

          forms[sec.section_key] = {
            title: sec.title || "",
            subtitle: sec.subtitle || "",
            body: bodyVal,
            image_url: sec.image_url || "",
            media_json: mediaJson || ""
          }
          if (sec.is_fallback) {
            fallbacks[`s:${sec.section_key}`] = { title: sec.title || "", subtitle: sec.subtitle || "", body: bodyVal }
            Object.assign(forms[sec.section_key], { title: "", subtitle: "", body: "" })
          }
          for (const item of sec.items || []) {
            iForms[item.id] = { title: item.title || "", subtitle: item.subtitle || "", body: item.body || "", image_url: item.image_url || "", link_url: item.link_url || "" }
            if (item.is_fallback) {
              fallbacks[`i:${item.id}`] = { title: item.title || "", subtitle: item.subtitle || "", body: item.body || "" }
              Object.assign(iForms[item.id], { title: "", subtitle: "", body: "" })
            }
          }
        }
        setSectionForms(forms)
        setItemForms(iForms)
        setFallbackText(fallbacks)
        setTouched({})
      })
      .catch((err) => {
        console.error("Failed to load CMS page:", config.slug, err)
        setPage({ slug: config.slug, sections: [] })
      })
      .finally(() => setLoading(false))
  }, [api, config.slug, selectedLang, module])

  useEffect(() => { load() }, [load])

  const findSection = (key) => (page?.sections || []).find(sec => sec.section_key === key)

  const handleSaveSection = (sectionKey) => {
    setSavingKey(sectionKey)
    const form = sectionForms[sectionKey] || { title: "", subtitle: "", body: "", image_url: "", media_json: "" }
    // Only send the fields this section actually declares — sending the other
    // (always-initialized) form keys as "" would silently blank out values in
    // columns this section never shows an editor for.
    const cfgSec = config.sections.find(cs => cs.key === sectionKey)
    const allowedNames = cfgSec ? cfgSec.fields.map(f => f.name) : Object.keys(form)
    // Section showing the English fallback: send only what the editor changed.
    const isFallback = !!fallbackText[`s:${sectionKey}`]
    const changed = touched[`s:${sectionKey}`] || {}
    const payload = {}
    // `shared: true` fields are the same in every language (URLs, emails…):
    // saved from the English editor only (QA 12/12 batch 2).
    const sharedNames = new Set((cfgSec?.fields || []).filter(f => f.shared).map(f => f.name))
    for (const name of allowedNames) {
      if (isFallback && !changed[name]) continue
      if (selectedLang !== "ENG" && sharedNames.has(name) && !cfgSec?.fixedLang) continue
      payload[name] = form[name]
    }
    if (isFallback && Object.keys(payload).length === 0) {
      setSavingKey(null)
      showToast(`Nothing typed — the website keeps showing the English text in ${CMS_LANG_NAMES[selectedLang] || selectedLang}.`, false)
      return
    }
    // A select with `jsonMirror` also keeps its value in media_json, which is
    // language-independent (the text columns get machine-translated).
    const mirrored = (cfgSec?.fields || []).filter(f => f.jsonMirror)
    if (mirrored.length) {
      const cfg = parseJsonObject(form.media_json)
      for (const f of mirrored) cfg[f.jsonMirror] = selectValue(f, form)
      payload.media_json = JSON.stringify(cfg)
      for (const f of mirrored) payload[f.name] = cfg[f.jsonMirror]
    }
    const saveLang = cfgSec?.fixedLang || selectedLang
    const p1 = api.updateSection(config.slug, sectionKey, payload, saveLang)
    const p2 = (sectionKey === "marquee" && config.slug === "global-header")
      ? api.updateSection("home", "header_marquee", payload, selectedLang).catch(() => {})
      : (sectionKey === "header_marquee" && config.slug === "home")
      ? api.updateSection("global-header", "marquee", payload, selectedLang).catch(() => {})
      : Promise.resolve()

    Promise.all([p1, p2])
      .then(() => { showToast(cfgSec?.fixedLang ? "Saved — applies to every language" : "Saved"); load() })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingKey(null))
  }

  const markTouched = (key, field) => setTouched(p => ({ ...p, [key]: { ...(p[key] || {}), [field]: true } }))
  // A language-independent field (`shared: true`) is edited in English only.
  const sharedLocked = (f) => !!f.shared && selectedLang !== "ENG"
  const sharedItemLocked = (cfgSec, name) => selectedLang !== "ENG" && !!cfgSec.sharedItemFields?.includes(name)
  // English text of a fallback section/item field ("" when the field has text of its own).
  const englishOf = (key, field) => {
    const fb = fallbackText[key]
    return fb && FALLBACK_TEXT_FIELDS.includes(field) ? String(fb[field] || "") : ""
  }
  const fallbackPlaceholder = (key, field, otherwise) => {
    const en = englishOf(key, field).trim()
    return en ? `English: ${en}` : otherwise
  }
  // Same for rich text fields: the English text without its tags, shortened.
  const richFallbackPlaceholder = (key, field, otherwise = "") => {
    const en = englishHint(englishOf(key, field))
    return en ? `English: ${en}` : otherwise
  }

  const updateSectionField = (sectionKey, field, value) => {
    setSectionForms(p => ({ ...p, [sectionKey]: { ...(p[sectionKey] || { title: "", subtitle: "", body: "", image_url: "", media_json: "" }), [field]: value } }))
    markTouched(`s:${sectionKey}`, field)
  }

  const updateItemField = (itemId, field, value) => {
    setItemForms(p => ({ ...p, [itemId]: { ...p[itemId], [field]: value } }))
    markTouched(`i:${itemId}`, field)
  }

  const handleAddItem = (sectionKey, items = []) => {
    setAddingItemKey(sectionKey)
    // New rows go last, each with its own sort_order (a shared fixed value made
    // the up/down arrows unable to move rows added one after another).
    const nextOrder = items.reduce((max, it) => Math.max(max, Number(it.sort_order) || 0), -1) + 1
    api.createItem(config.slug, sectionKey, { title: "New item", sort_order: nextOrder }, selectedLang)
      .then(() => { 
        load() 
        showToast(selectedLang === "ENG" ? "Item added & auto-translated" : "Item added") 
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setAddingItemKey(null))
  }

  const handleSaveItem = (sectionKey, itemId) => {
    // Item showing the English fallback: send only what the editor changed.
    const isFallback = !!fallbackText[`i:${itemId}`]
    let payload = itemForms[itemId]
    if (isFallback) {
      const changed = touched[`i:${itemId}`] || {}
      payload = Object.fromEntries(Object.entries(itemForms[itemId] || {}).filter(([name]) => changed[name]))
      if (Object.keys(payload).length === 0) {
        showToast(`Nothing typed — the website keeps showing the English text in ${CMS_LANG_NAMES[selectedLang] || selectedLang}.`, false)
        return
      }
    }
    // Language-independent row fields (category, phone number, platform…) are
    // saved from the English editor only: a Spanish/French save would store a
    // per-language copy that later English edits no longer reach.
    const itemCfg = config.sections.find(cs => cs.key === sectionKey)
    if (selectedLang !== "ENG" && itemCfg?.sharedItemFields?.length) {
      payload = Object.fromEntries(Object.entries(payload || {}).filter(([name]) => !itemCfg.sharedItemFields.includes(name)))
    }
    setSavingItemId(itemId)
    api.updateItem(config.slug, sectionKey, itemId, payload, selectedLang)
      .then(() => {
        showToast(selectedLang === "ENG" && !isCityPage ? "Item saved & auto-translated" : "Item saved")
        // The item now has text of its own in this language: fields left empty stay empty.
        if (isFallback && FALLBACK_TEXT_FIELDS.some(n => String(payload[n] || "").trim())) {
          setFallbackText(p => { const next = { ...p }; delete next[`i:${itemId}`]; return next })
        }
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingItemId(null))
  }

  const handleDeleteItem = (sectionKey, itemId) => {
    if (!window.confirm("Delete this item? This cannot be undone.")) return
    api.deleteItem(config.slug, sectionKey, itemId)
      .then(() => { load(); showToast("Item deleted") })
      .catch(e => showToast(e.message, false))
  }

  const handleMoveItem = (sectionKey, items, index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= items.length) return
    // Renumber the rows 0…n-1 in their new order and save only the ones that
    // change. (Swapping the two sort_order values did nothing when both rows
    // had the same value, e.g. rows added one after another.) The order is
    // shared by every language.
    const next = [...items]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    const updates = next
      .map((it, i) => (Number(it.sort_order) === i ? null : api.updateItem(config.slug, sectionKey, it.id, { sort_order: i }, selectedLang)))
      .filter(Boolean)
    Promise.all(updates)
      .then(load)
      .catch(e => { showToast(e.message, false); load() })
  }

  // Icon / photo choices save straight away (like image uploads), so they can
  // never be lost by forgetting to press Save.
  const saveItemImage = (sectionKey, itemId, value, message) => {
    updateItemField(itemId, "image_url", value)
    setUploadingItemId(itemId)
    api.updateItem(config.slug, sectionKey, itemId, { image_url: value }, selectedLang)
      .then(() => showToast(message))
      .catch(err => showToast(err.message || "Save failed", false))
      .finally(() => setUploadingItemId(null))
  }

  // Picture stored in an item's link_url (itemFieldTypes { link_url: "image" }):
  // uploaded and saved straight away, always in English — the backend copies an
  // English link_url to every language. The other fields of the item keep
  // their unsaved edits (no reload).
  const saveItemPicture = (sectionKey, itemId, file) => {
    setUploadingPictureId(itemId)
    const run = file instanceof File
      ? uploadsApi.upload(file).then(res => {
          if (!res?.url) throw new Error("Upload failed")
          return api.updateItem(config.slug, sectionKey, itemId, { link_url: res.url }, "ENG").then(() => res.url)
        })
      : api.updateItem(config.slug, sectionKey, itemId, { link_url: "" }, "ENG").then(() => "")
    run
      .then(url => {
        setItemForms(p => ({ ...p, [itemId]: { ...p[itemId], link_url: url } }))
        showToast(url ? "Picture uploaded and saved (all languages)" : "Picture removed")
      })
      .catch(err => showToast(err.message || "Upload failed", false))
      .finally(() => setUploadingPictureId(null))
  }

  // Hero slideshow (`type: "imageList"`): the ordered image URLs live in the
  // section's language-independent media_json under f.jsonKey ("images"),
  // merged with its other keys (e.g. hidden) — never replacing them. Every
  // change is saved straight away, like image uploads. image_url keeps the
  // first image (the main / share image, and what older readers use).
  const saveImageList = (sectionKey, f, update, message) => {
    const form = sectionFormsRef.current[sectionKey] || { title: "", subtitle: "", body: "", image_url: "", media_json: "" }
    const nextList = update(imageListOf(form, f).images)
    const cfg = parseJsonObject(form.media_json)
    cfg[f.jsonKey || "images"] = nextList
    const nextJson = JSON.stringify(cfg)
    const imageUrl = nextList[0] || ""
    sectionFormsRef.current = { ...sectionFormsRef.current, [sectionKey]: { ...form, [f.name]: nextJson, image_url: imageUrl } }
    updateSectionField(sectionKey, f.name, nextJson)
    updateSectionField(sectionKey, "image_url", imageUrl)
    setUploadingKey(sectionKey)
    return api.updateSection(config.slug, sectionKey, { [f.name]: nextJson, image_url: imageUrl }, selectedLang)
      .then(() => { showToast(message); load() })
      .catch(err => showToast(err.message || "Save failed", false))
      .finally(() => setUploadingKey(null))
  }

  const uploadImageList = async (sectionKey, f, files) => {
    setUploadingKey(sectionKey)
    const urls = []
    let failed = 0
    let reason = ""
    for (const file of files) {
      try {
        const res = await uploadsApi.upload(file)
        if (res?.url) urls.push(res.url)
        else failed += 1
      } catch (err) {
        console.error("Hero image upload failed:", file?.name, err)
        failed += 1
        reason = reason || `${file?.name ? `${file.name}: ` : ""}${err?.message || "upload failed"}`
      }
    }
    if (!urls.length) {
      setUploadingKey(null)
      showToast(`${failed > 1 ? `${failed} uploads failed` : "Upload failed"}${reason ? ` — ${reason}` : ""}`, false)
      return
    }
    const done = urls.length === 1 ? "Image uploaded and saved" : `${urls.length} images uploaded and saved`
    saveImageList(sectionKey, f, current => [...current, ...urls], failed ? `${done} — ${failed} failed` : done)
  }

  const saveSectionIcon = (sectionKey, fieldName, value) => {
    updateSectionField(sectionKey, fieldName, value)
    setUploadingKey(sectionKey)
    api.updateSection(config.slug, sectionKey, { [fieldName]: value }, selectedLang)
      .then(() => showToast(value ? "Icon saved" : "Icon removed"))
      .catch(err => showToast(err.message || "Save failed", false))
      .finally(() => setUploadingKey(null))
  }

  if (!config) return null

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={pageLabel}
        subtitle={t("content.page_content_subtitle", `Edit the exact fields used on the ${module === "trips" ? "Trips" : "Tours"} website's ${pageLabel}.`)}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, background: "#f5f5f7", padding: "12px 16px", borderRadius: 8, border: "1px solid #e5e5ea" }}>
        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
        <div style={{ display: "flex", gap: 6 }}>
          {(module === "tours"
            ? [
                { code: "ENG", label: "English" },
                { code: "ESP", label: "Spanish" },
                { code: "FRA", label: "French" },
                { code: "PORT", label: "Portuguese" },
                { code: "CAT", label: "Catalan" }
              ]
            : [
                { code: "ENG", label: "English" },
                { code: "ESP", label: "Spanish" },
                { code: "FRA", label: "French" }
              ]
          ).map(lang => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setSelectedLang(lang.code)}
              style={{
                padding: "5px 12px",
                fontSize: "0.75rem",
                fontWeight: 700,
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                transition: "background 0.2s, color 0.2s",
                background: selectedLang === lang.code ? "#FF6B5A" : "#e5e5ea",
                color: selectedLang === lang.code ? "#ffffff" : "#48484a"
              }}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 20, padding: "8px 14px", borderRadius: 6, fontSize: "0.75rem", display: "flex", alignItems: "center", gap: 8, background: selectedLang === "ENG" ? "#eef6ff" : "#fbf7ee", border: `1px solid ${selectedLang === "ENG" ? "#cce3ff" : "#fae6b8"}`, color: selectedLang === "ENG" ? "#1d5bb9" : "#875f10" }}>
        {isCityPage ? (
          <span><Globe size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} /><strong>{selectedLang === "ENG" ? "English" : selectedLang === "ESP" ? "Spanish" : selectedLang === "FRA" ? "French" : selectedLang === "PORT" ? "Portuguese" : "Catalan"} version.</strong> City pages are never machine-translated: each language keeps its own text (imported from its language website — .com, .es, .fr, .com.br, .cat). A language left empty shows the English text.</span>
        ) : selectedLang === "ENG" ? (
          <span><Sparkles size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} /><strong>English is the primary source language:</strong> Saving changes here automatically translates and saves content into {module === "tours" ? "Spanish, French, Portuguese and Catalan" : "Spanish and French (the languages of the Trips website)"}.</span>
        ) : (
          <span><Globe size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} /><strong>Language-specific override:</strong> Editing {selectedLang === "ESP" ? "Spanish" : selectedLang === "FRA" ? "French" : selectedLang === "PORT" ? "Portuguese" : "Catalan"}. Auto-translated from English, but you can customize it anytime.</span>
        )}
      </div>

      {intro}

      {pageKey === "club" && !loading && (
        <ClubLivePreview
          sectionForms={sectionForms}
          itemForms={itemForms}
          selectedLang={selectedLang}
          items={findSection("privileges")?.items || []}
        />
      )}

      {!loading && config.sections.length > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", margin: "0 0 12px" }}>
          <span style={{ fontSize: "0.75rem", color: C.subtle }}>
            {config.sections.length} sections{isCityPage ? ", in the order they appear on the website" : ""} — click a title to open or close a section.
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => setAllCollapsed(false)} style={{ ...s.btnGhost, height: 30, padding: "0 12px", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ChevronsUpDown size={14} /> Expand all
            </button>
            <button type="button" onClick={() => setAllCollapsed(true)} style={{ ...s.btnGhost, height: 30, padding: "0 12px", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ChevronsDownUp size={14} /> Collapse all
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
      ) : config.sections.map(cfgSec => {
        const sec = findSection(cfgSec.key) || { section_key: cfgSec.key, items: [] }
        const form = sectionForms[cfgSec.key] || { title: "", subtitle: "", body: "", image_url: "", media_json: "" }
        const items = sec.items || []
        const secKey = `s:${cfgSec.key}`
        const showFallbackNote = cfgSec.fields.some(f => englishOf(secKey, f.name).trim())
        const collapsed = isCollapsed(cfgSec.key)
        const hiddenOnSite = cfgSec.fields.some(f => f.type === "visibility") && !!parseJsonObject(form.media_json).hidden
        const bodyId = `cms-section-${config.slug}-${cfgSec.key}`
        return (
          <Fragment key={cfgSec.key}>
            {cfgSec.groupBefore && (
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.06em", margin: "28px 0 10px", paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
                {cfgSec.groupBefore}
              </div>
            )}
            {cfgSec.autoBefore && <AutoPartNote text={cfgSec.autoBefore} />}
            <div style={{ ...s.card, marginBottom: collapsed ? 10 : 20, padding: collapsed ? "14px 24px" : s.card.padding }}>
              <button
                type="button"
                onClick={() => toggleSection(cfgSec.key)}
                aria-expanded={!collapsed}
                aria-controls={bodyId}
                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", background: "none", border: "none", padding: 0, margin: 0, cursor: "pointer", textAlign: "left", fontFamily: "inherit", color: C.dark }}
              >
                {collapsed ? <ChevronRight size={18} color={C.muted} style={{ flexShrink: 0 }} /> : <ChevronDown size={18} color={C.muted} style={{ flexShrink: 0 }} />}
                <span style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: "0.9rem" }}>{cfgSec.label}</span>
                {hiddenOnSite && <Badge label="Hidden" color="yellow" />}
                {cfgSec.hasItems && <span style={{ fontSize: "0.72rem", color: C.subtle, whiteSpace: "nowrap" }}>{items.length} {items.length === 1 ? "item" : "items"}</span>}
              </button>
              {!collapsed && (
                <div id={bodyId} style={{ marginTop: 16 }}>
                  {cfgSec.help && <div style={{ fontSize: "0.75rem", color: C.subtle, margin: "-8px 0 16px 28px", lineHeight: 1.45 }}>{cfgSec.help}</div>}
                  {showFallbackNote && (
                    <div data-testid="cms-fallback-note" style={{ fontSize: "0.74rem", color: "#875f10", background: "#fbf7ee", border: "1px solid #fae6b8", borderRadius: 6, padding: "6px 10px", marginBottom: 16, lineHeight: 1.45 }}>
                      No {CMS_LANG_NAMES[selectedLang] || selectedLang} text yet — the website shows the English text here. The fields are empty, with the English text as a hint; saving sends only the fields you type (fields left empty then stay empty in {CMS_LANG_NAMES[selectedLang] || selectedLang}).
                    </div>
                  )}
                  {cfgSec.fixedLang && cfgSec.fixedLang !== selectedLang && (
                    <div style={{ fontSize: "0.74rem", color: "#875f10", background: "#fbf7ee", border: "1px solid #fae6b8", borderRadius: 6, padding: "6px 10px", marginBottom: 16 }}>
                      This setting is the same in every language — saving it here saves the English value.
                    </div>
                  )}

                  {cfgSec.fields.map(f => (
                    <Field key={f.name} label={f.label} top={f.type === "richtext" || f.type === "imageList"}>
                      {f.type === "icon" ? (
                        <IconPicker
                          value={form[f.name]}
                          busy={uploadingKey === cfgSec.key}
                          onChange={(val) => saveSectionIcon(cfgSec.key, f.name, val)}
                        />
                      ) : f.type === "heroMedia" ? (
                        <HeroMediaEditor
                          value={form[f.name]}
                          module={module}
                          uploadingSlot={
                            uploadingHeroSlot && uploadingHeroSlot.startsWith(`${cfgSec.key}:`)
                              ? Number(uploadingHeroSlot.split(":")[1])
                              : null
                          }
                          onChange={(nextJson) => {
                            updateSectionField(cfgSec.key, f.name, nextJson)
                            api.updateSection(config.slug, cfgSec.key, { [f.name]: nextJson }, selectedLang)
                              .then(() => { showToast("Hero media saved"); load() })
                              .catch(err => showToast(err.message || "Save failed", false))
                          }}
                          onUploadFile={(slot, file, mode, items, links = []) => {
                            setUploadingHeroSlot(`${cfgSec.key}:${slot}`)
                            let converting = false
                            uploadsApi.upload(file)
                              .then(res => {
                                converting = Boolean(res.processing)
                                const nextItems = [...items]
                                nextItems[slot] = res.url
                                const nextJson = JSON.stringify({ mode, items: nextItems, links })
                                updateSectionField(cfgSec.key, f.name, nextJson)
                                return api.updateSection(config.slug, cfgSec.key, { [f.name]: nextJson }, selectedLang)
                              })
                              .then(() => { showToast(converting ? VIDEO_CONVERTING_TOAST : "Hero media uploaded and saved"); load() })
                              .catch(err => showToast(err.message || "Upload failed", false))
                              .finally(() => setUploadingHeroSlot(null))
                          }}
                          onClearSlot={(slot, mode, items, links = []) => {
                            const nextItems = [...items]
                            nextItems[slot] = ""
                            const nextJson = JSON.stringify({ mode, items: nextItems, links })
                            updateSectionField(cfgSec.key, f.name, nextJson)
                            api.updateSection(config.slug, cfgSec.key, { [f.name]: nextJson }, selectedLang)
                              .then(() => { showToast("Hero media cleared"); load() })
                              .catch(err => showToast(err.message || "Clear failed", false))
                          }}
                        />
                      ) : (f.type === "image" || f.type === "video") ? (
                        <ImageDropzone
                          value={form[f.name]}
                          module={module}
                          onChange={(val) => {
                            if (val instanceof File) {
                              setUploadingKey(cfgSec.key)
                              let converting = false
                              uploadsApi.upload(val)
                                .then(res => {
                                  converting = Boolean(res.processing)
                                  updateSectionField(cfgSec.key, f.name, res.url)
                                  // Images/videos save immediately on upload — no separate "Save" click
                                  // needed, so a selected image/video can never be lost by forgetting it.
                                  return api.updateSection(config.slug, cfgSec.key, { [f.name]: res.url }, selectedLang)
                                })
                                .then(() => { showToast(converting ? VIDEO_CONVERTING_TOAST : f.type === "video" ? "Video uploaded and saved" : "Image uploaded and saved"); load() })
                                .catch(err => showToast(err.message || "Upload failed", false))
                                .finally(() => setUploadingKey(null))
                            } else {
                              updateSectionField(cfgSec.key, f.name, "")
                              api.updateSection(config.slug, cfgSec.key, { [f.name]: "" }, selectedLang).then(load).catch(() => {})
                            }
                          }}
                          uploading={uploadingKey === cfgSec.key}
                          label={f.label}
                          isVideo={f.type === "video"}
                        />
                      ) : f.type === "cataloguePdfs" ? (
                        <CataloguePdfsEditor
                          section={findSection(cfgSec.key)}
                          pageSlug={config.slug}
                          sectionKey={cfgSec.key}
                          api={api}
                          onSaved={load}
                          showToast={showToast}
                        />
                      ) : f.type === "pdf" ? (
                        <div style={{ display: "grid", gap: 8 }}>
                          {form[f.name] ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", border: "1px solid #e5e5ea", borderRadius: 6, background: "#fafafa" }}>
                              <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#B91C1C" }}>PDF</span>
                              <a href={form[f.name]} target="_blank" rel="noreferrer" style={{ flex: 1, minWidth: 0, fontSize: "0.78rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {decodeURIComponent(String(form[f.name]).split("/").pop() || "catalogue.pdf")}
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  updateSectionField(cfgSec.key, f.name, "")
                                  api.updateSection(config.slug, cfgSec.key, { [f.name]: "" }, selectedLang)
                                    .then(() => { showToast("PDF removed"); load() })
                                    .catch(err => showToast(err.message || "Remove failed", false))
                                }}
                                style={{ border: "none", background: "none", cursor: "pointer", fontSize: "0.75rem", color: "#6b7280" }}
                              >
                                Remove
                              </button>
                            </div>
                          ) : (
                            <div style={{ fontSize: "0.75rem", color: C.subtle }}>No PDF uploaded — visitors still give their email, and the email contains a link to the catalogue page instead.</div>
                          )}
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            disabled={uploadingKey === cfgSec.key}
                            onChange={e => {
                              const file = e.target.files?.[0]
                              e.target.value = ""
                              if (!file) return
                              setUploadingKey(cfgSec.key)
                              itineraryDocsApi.upload(file)
                                .then(res => {
                                  updateSectionField(cfgSec.key, f.name, res.url)
                                  return api.updateSection(config.slug, cfgSec.key, { [f.name]: res.url }, selectedLang)
                                })
                                .then(() => { showToast("PDF uploaded and saved"); load() })
                                .catch(err => showToast(err.message || "Upload failed", false))
                                .finally(() => setUploadingKey(null))
                            }}
                          />
                          {uploadingKey === cfgSec.key && <div style={{ fontSize: "0.75rem", color: C.subtle }}>Uploading…</div>}
                        </div>
                      ) : f.type === "heroStyling" ? (
                        <HeroStylingEditor
                          value={form[f.name]}
                          onChange={(nextJson) => updateSectionField(cfgSec.key, f.name, nextJson)}
                          previewHeading={form.title}
                          previewSubtitle={form.subtitle}
                        />
                      ) : f.type === "mapColors" ? (
                        <MapColorsEditor
                          value={form[f.name]}
                          onChange={(nextJson) => updateSectionField(cfgSec.key, f.name, nextJson)}
                        />
                      ) : f.type === "jsonSelect" ? (
                        (() => {
                          let cfg = {}
                          try { cfg = form.media_json ? JSON.parse(form.media_json) : {} } catch { cfg = {} }
                          return (
                            <select
                              style={{ ...s.input, cursor: "pointer" }}
                              value={cfg[f.jsonKey] || (f.options?.[0]?.value ?? "")}
                              onChange={e => updateSectionField(cfgSec.key, "media_json", JSON.stringify({ ...cfg, [f.jsonKey]: e.target.value }))}
                            >
                              {(f.options || []).map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                            </select>
                          )
                        })()
                      ) : f.type === "visibility" ? (
                        // Show/hide switch stored in the section's language-independent media_json.
                        (() => {
                          let cfg = {}
                          try { cfg = form.media_json ? JSON.parse(form.media_json) : {} } catch { cfg = {} }
                          return (
                            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", cursor: "pointer" }}>
                              <input
                                type="checkbox"
                                checked={!!cfg.hidden}
                                onChange={e => updateSectionField(cfgSec.key, "media_json", JSON.stringify({ ...cfg, hidden: e.target.checked }))}
                              />
                              Hide this section on the website (all languages)
                            </label>
                          )
                        })()
                      ) : f.type === "select" ? (
                        <select
                          style={{ ...s.input, cursor: "pointer" }}
                          value={f.jsonMirror ? selectValue(f, form) : (form[f.name] || (f.options?.[0]?.value ?? ""))}
                          onChange={e => {
                            updateSectionField(cfgSec.key, f.name, e.target.value)
                            if (f.jsonMirror) updateSectionField(cfgSec.key, "media_json", JSON.stringify({ ...parseJsonObject(form.media_json), [f.jsonMirror]: e.target.value }))
                          }}
                        >
                          {(f.options || []).map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      ) : f.type === "richtext" ? (
                        <CmsRichTextField
                          value={form[f.name]}
                          onChange={(val) => updateSectionField(cfgSec.key, f.name, val)}
                          placeholder={richFallbackPlaceholder(secKey, f.name)}
                          ariaLabel={f.label}
                        />
                      ) : f.type === "imageList" ? (
                        (() => {
                          const { images, fromLegacy } = imageListOf(form, f)
                          return (
                            <ImageListEditor
                              images={images}
                              fromLegacy={fromLegacy}
                              busy={uploadingKey === cfgSec.key}
                              onAdd={(files) => uploadImageList(cfgSec.key, f, files)}
                              onRemove={(idx) => {
                                if (!window.confirm("Remove this image from the slideshow?")) return
                                saveImageList(cfgSec.key, f, list => list.filter((_, i) => i !== idx), "Image removed")
                              }}
                              onMove={(idx, dir) => saveImageList(cfgSec.key, f, list => {
                                const next = [...list]
                                const target = idx + dir
                                if (target < 0 || target >= next.length) return next
                                const [moved] = next.splice(idx, 1)
                                next.splice(target, 0, moved)
                                return next
                              }, "Order saved")}
                            />
                          )
                        })()
                      ) : f.type === "textarea" ? (
                        <textarea style={{ ...s.textarea, minHeight: 80 }} value={form[f.name]} disabled={sharedLocked(f)} placeholder={fallbackPlaceholder(secKey, f.name)} onChange={e => updateSectionField(cfgSec.key, f.name, e.target.value)} />
                      ) : (
                        <input type="text" style={s.input} value={form[f.name]} disabled={sharedLocked(f)} placeholder={fallbackPlaceholder(secKey, f.name)} onChange={e => updateSectionField(cfgSec.key, f.name, e.target.value)} />
                      )}
                      {sharedLocked(f) && <div style={{ fontSize: "0.72rem", color: "#875f10", marginTop: 4 }}>Same in every language — edit it in English.</div>}
                      {form[f.name] && englishOf(secKey, f.name).trim() && <div style={fallbackHintStyle}>English: {englishHint(englishOf(secKey, f.name))}</div>}
                      {f.help && <div style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 4, lineHeight: 1.4 }}>{f.help}</div>}
                    </Field>
                  ))}

                  {cfgSec.fields.length > 0 && !cfgSec.autoSaves && (
                    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: cfgSec.hasItems ? 20 : 0 }}>
                      <button onClick={() => handleSaveSection(cfgSec.key)} disabled={savingKey === cfgSec.key} style={s.btnPrimary}>
                        {savingKey === cfgSec.key ? t("actions.saving", "Saving…") : t("actions.save", "Save")}
                      </button>
                    </div>
                  )}

                  {cfgSec.hasItems && (
                    <div style={{ background: C.bg, borderRadius: 8, padding: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: "0.78rem", fontWeight: 700, color: C.mid }}>{cfgSec.itemsLabel} ({items.length})</span>
                        {!cfgSec.fixedItems && (
                          <button onClick={() => handleAddItem(cfgSec.key, items)} disabled={addingItemKey === cfgSec.key} style={{ ...s.btnGhost, height: 30, fontSize: "0.72rem" }}>
                            {addingItemKey === cfgSec.key ? t("actions.saving", "Adding…") : t("content.add_item", "+ Add Item")}
                          </button>
                        )}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: C.subtle, marginBottom: 12 }}>{cfgSec.itemsHelp || cfgSec.itemsLabel}</div>

                      {items.length === 0 ? (
                        <div style={{ fontSize: "0.78rem", color: C.subtle, padding: "8px 0" }}>{t("content.no_items", "No items yet.")}</div>
                      ) : items.map((item, idx) => {
                        const iform = itemForms[item.id] || { title: "", subtitle: "", image_url: "", link_url: "" }
                        // Which sub-fields this item type actually needs — e.g. a
                        // plain bullet only needs Title; a discount tier needs
                        // Title+Body; a link needs Title+Link URL. Defaults to the
                        // full set for backward compatibility.
                        const itemFields = cfgSec.itemFields || ["title", "subtitle", "body", "link_url", "image_url"]
                        const fieldLabel = (name, fallback) => (cfgSec.itemFieldLabels && cfgSec.itemFieldLabels[name]) || fallback
                        const imageType = cfgSec.itemFieldTypes?.image_url || "image"
                        const linkType = cfgSec.itemFieldTypes?.link_url || "text"
                        // Opt-in rich text per item field: itemFieldTypes { title|body: "richtext" }.
                        const isRichItemField = (name) => cfgSec.itemFieldTypes?.[name] === "richtext"
                        // Visible label above each field (placeholders disappear once a field is filled).
                        const itemLabel = (name, fallback) => <span style={itemLabelStyle}>{fieldLabel(name, fallback)}</span>
                        // Item showing the English fallback (city pages): empty fields, English as a hint.
                        const itemKey = `i:${item.id}`
                        const itemIsFallback = FALLBACK_TEXT_FIELDS.some(n => itemFields.includes(n) && englishOf(itemKey, n).trim())
                        const itemEnglishHint = (name) => (iform[name] && englishOf(itemKey, name).trim()
                          ? <div style={{ ...fallbackHintStyle, marginTop: 2, marginBottom: 4 }}>English: {englishHint(englishOf(itemKey, name))}</div>
                          : null)
                        return (
                          <div key={item.id} style={{ background: C.white, border: `1px solid ${itemIsFallback ? "#fae6b8" : C.border}`, borderRadius: 8, padding: 12, marginBottom: 10 }}>
                            {itemIsFallback && (
                              <div style={{ fontSize: "0.7rem", color: "#875f10", marginBottom: 6 }}>
                                No {CMS_LANG_NAMES[selectedLang] || selectedLang} text yet — the website shows the English text. Only the fields you type are saved.
                              </div>
                            )}
                            <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-end" }}>
                              {(!itemFields.includes("title") && module === "tours") ? (
                                <span style={{ flex: 1, fontSize: "0.74rem", fontWeight: 600, color: C.subtle, paddingLeft: 4, alignSelf: "center" }}>Item #{idx + 1}</span>
                              ) : isRichItemField("title") ? (
                                // A <div>, not a <label>: a label would forward clicks to the toolbar buttons.
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  {itemLabel("title", "Title")}
                                  <CmsRichTextField
                                    compact
                                    value={iform.title}
                                    onChange={(val) => updateItemField(item.id, "title", val)}
                                    placeholder={richFallbackPlaceholder(itemKey, "title")}
                                    ariaLabel={fieldLabel("title", "Title")}
                                  />
                                </div>
                              ) : (
                                <label style={{ flex: 1, minWidth: 0, margin: 0 }}>
                                  {itemLabel("title", "Title")}
                                  <input type="text" style={{ ...s.input, height: 34 }} value={iform.title} onChange={e => updateItemField(item.id, "title", e.target.value)} placeholder={fallbackPlaceholder(itemKey, "title", fieldLabel("title", "Title"))} />
                                </label>
                              )}
                              {!cfgSec.fixedItems && (
                                <>
                                  <button onClick={() => handleMoveItem(cfgSec.key, items, idx, -1)} disabled={idx === 0} style={{ ...s.btnIcon, height: 34 }} title="Move up" aria-label="Move up">↑</button>
                                  <button onClick={() => handleMoveItem(cfgSec.key, items, idx, 1)} disabled={idx === items.length - 1} style={{ ...s.btnIcon, height: 34 }} title="Move down" aria-label="Move down">↓</button>
                                </>
                              )}
                            </div>
                            {itemFields.includes("title") && itemEnglishHint("title")}
                            {itemFields.includes("subtitle") && (
                              <label style={{ display: "block", margin: "0 0 8px" }}>
                                {itemLabel("subtitle", "Subtitle (optional)")}
                                <input type="text" style={{ ...s.input, height: 34 }} value={iform.subtitle} onChange={e => updateItemField(item.id, "subtitle", e.target.value)} placeholder={fallbackPlaceholder(itemKey, "subtitle", fieldLabel("subtitle", "Subtitle (optional)"))} />
                                {itemEnglishHint("subtitle")}
                              </label>
                            )}
                            {itemFields.includes("body") && isRichItemField("body") && (
                              <div style={{ margin: "0 0 8px" }}>
                                {itemLabel("body", "Body (optional)")}
                                <CmsRichTextField
                                  compact
                                  value={iform.body || ""}
                                  onChange={(val) => updateItemField(item.id, "body", val)}
                                  placeholder={richFallbackPlaceholder(itemKey, "body")}
                                  ariaLabel={fieldLabel("body", "Body (optional)")}
                                />
                                {itemEnglishHint("body")}
                              </div>
                            )}
                            {itemFields.includes("body") && !isRichItemField("body") && (
                              <label style={{ display: "block", margin: "0 0 8px" }}>
                                {itemLabel("body", "Body (optional)")}
                                <textarea style={{ ...s.textarea, minHeight: 50, display: "block" }} value={iform.body || ""} onChange={e => updateItemField(item.id, "body", e.target.value)} placeholder={fallbackPlaceholder(itemKey, "body", fieldLabel("body", "Body (optional)"))} />
                                {itemEnglishHint("body")}
                              </label>
                            )}
                            {itemFields.includes("link_url") && linkType === "readonly" && (
                              <div style={{ margin: "0 0 8px", fontSize: "0.72rem", color: C.subtle }}>
                                {fieldLabel("link_url", "Key")}: <code>{iform.link_url || "—"}</code>
                              </div>
                            )}
                            {itemFields.includes("link_url") && linkType === "select" && (
                              <label style={{ display: "block", margin: "0 0 8px" }}>
                                {itemLabel("link_url", "Choice")}
                                <ItemSelect
                                  value={iform.link_url}
                                  options={cfgSec.itemFieldOptions?.link_url || []}
                                  disabled={sharedItemLocked(cfgSec, "link_url")}
                                  onChange={val => updateItemField(item.id, "link_url", val)}
                                />
                                {sharedItemLocked(cfgSec, "link_url") && <SharedNote />}
                              </label>
                            )}
                            {itemFields.includes("link_url") && !["image", "select", "readonly"].includes(linkType) && (
                              <label style={{ display: "block", margin: "0 0 8px" }}>
                                {itemLabel("link_url", "Link URL (optional)")}
                                <input type="text" style={{ ...s.input, height: 34 }} value={iform.link_url} disabled={sharedItemLocked(cfgSec, "link_url")} onChange={e => updateItemField(item.id, "link_url", e.target.value)} placeholder={fieldLabel("link_url", "Link URL (optional)")} />
                                {sharedItemLocked(cfgSec, "link_url") && <SharedNote />}
                              </label>
                            )}
                            {itemFields.includes("link_url") && linkType === "image" && (
                              // itemFieldTypes { link_url: "image" }: the item's link_url holds an
                              // uploaded picture (e.g. Club benefit cards, #3). Saved on upload, in
                              // English so it applies to every language.
                              <div style={{ marginBottom: 8, maxWidth: 420 }}>
                                {itemLabel("link_url", "Picture")}
                                <ImageDropzone
                                  value={iform.link_url || ""}
                                  module={module}
                                  compact
                                  prompt="Drag & drop the picture here"
                                  label={fieldLabel("link_url", "Picture")}
                                  uploading={uploadingPictureId === item.id}
                                  onChange={(val) => saveItemPicture(cfgSec.key, item.id, val)}
                                />
                                <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 4 }}>Saved as soon as it is uploaded · same picture in every language.</div>
                              </div>
                            )}
                            {itemFields.includes("image_url") && imageType === "icon" && (
                              <div style={{ marginBottom: 8 }}>
                                {itemLabel("image_url", "Icon")}
                                <IconPicker
                                  value={iform.image_url}
                                  busy={uploadingItemId === item.id}
                                  onChange={(val) => saveItemImage(cfgSec.key, item.id, val, val ? "Icon saved" : "Icon removed")}
                                />
                              </div>
                            )}
                            {itemFields.includes("image_url") && imageType === "select" && (
                              <label style={{ display: "block", margin: "0 0 8px" }}>
                                {itemLabel("image_url", "Choice")}
                                <ItemSelect
                                  value={iform.image_url}
                                  options={cfgSec.itemFieldOptions?.image_url || []}
                                  disabled={sharedItemLocked(cfgSec, "image_url")}
                                  onChange={val => updateItemField(item.id, "image_url", val)}
                                />
                                {sharedItemLocked(cfgSec, "image_url") && <SharedNote />}
                              </label>
                            )}
                            {itemFields.includes("image_url") && imageType === "socialPlatform" && (
                              // Stored as "platform" or "platform|hidden" (Trips footer, QA 12/12 #6).
                              <div style={{ display: "flex", gap: 12, alignItems: "flex-end", margin: "0 0 8px", flexWrap: "wrap" }}>
                                <label style={{ margin: 0, minWidth: 180 }}>
                                  {itemLabel("image_url", "Platform (icon)")}
                                  <ItemSelect
                                    value={(iform.image_url || "").split("|")[0]}
                                    options={SOCIAL_PLATFORM_OPTIONS}
                                    disabled={sharedItemLocked(cfgSec, "image_url")}
                                    onChange={val => updateItemField(item.id, "image_url", [val, ...((iform.image_url || "").includes("|hidden") ? ["hidden"] : [])].join("|"))}
                                  />
                                </label>
                                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", margin: "0 0 8px" }}>
                                  <input
                                    type="checkbox"
                                    checked={!(iform.image_url || "").includes("|hidden")}
                                    disabled={sharedItemLocked(cfgSec, "image_url")}
                                    onChange={e => updateItemField(item.id, "image_url", [(iform.image_url || "").split("|")[0], ...(e.target.checked ? [] : ["hidden"])].join("|"))}
                                  />
                                  Show on the website
                                </label>
                                {sharedItemLocked(cfgSec, "image_url") && <SharedNote />}
                              </div>
                            )}
                            {itemFields.includes("image_url") && !["icon", "select", "socialPlatform"].includes(imageType) && (
                              <div style={{ marginBottom: 8 }}>
                                <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                                  {itemLabel("image_url", "Image")}
                                  {imageType === "tripPhoto" && (
                                    <button
                                      type="button"
                                      onClick={() => setPhotoPickerFor({ sectionKey: cfgSec.key, itemId: item.id })}
                                      disabled={uploadingItemId === item.id}
                                      style={{ ...s.btnGhost, height: 28, padding: "0 12px", fontSize: "0.7rem", marginBottom: 4 }}
                                    >
                                      Choose from trip photos
                                    </button>
                                  )}
                                </div>
                                <ImageDropzone
                                  value={iform.image_url}
                                  module={module}
                                  onChange={(val) => {
                                    if (val instanceof File) {
                                      setUploadingItemId(item.id)
                                      uploadsApi.upload(val)
                                        .then(res => {
                                          updateItemField(item.id, "image_url", res.url)
                                          // Images save immediately on upload — no separate "Save"
                                          // click needed, so a selected image can never be lost.
                                          return api.updateItem(config.slug, cfgSec.key, item.id, { image_url: res.url }, selectedLang)
                                        })
                                        .then(() => { showToast("Image uploaded and saved"); load() })
                                        .catch(err => showToast(err.message || "Upload failed", false))
                                        .finally(() => setUploadingItemId(null))
                                    } else {
                                      updateItemField(item.id, "image_url", "")
                                      api.updateItem(config.slug, cfgSec.key, item.id, { image_url: "" }, selectedLang).then(load).catch(() => {})
                                    }
                                  }}
                                  uploading={uploadingItemId === item.id}
                                  label={fieldLabel("image_url", `Item Image`)}
                                />
                              </div>
                            )}
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                              {!cfgSec.fixedItems && (
                                <button onClick={() => handleDeleteItem(cfgSec.key, item.id)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.75rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                              )}
                              <button onClick={() => handleSaveItem(cfgSec.key, item.id)} disabled={savingItemId === item.id} style={{ ...s.btnPrimary, height: 32, fontSize: "0.72rem" }}>
                                {savingItemId === item.id ? t("actions.saving", "Saving…") : t("actions.save", "Save")}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
            {cfgSec.autoAfter && <AutoPartNote text={cfgSec.autoAfter} />}
          </Fragment>
        )
      })}

      {seoPath && !loading && (
        <div style={{ marginTop: 28 }}>
          <SeoEditor key={`${module}:${seoPath}`} path={seoPath} site={module === "tours" ? "tours" : "trips"} label={pageLabel} collapsible />
        </div>
      )}

      <TripPhotoPicker
        show={!!photoPickerFor}
        currentUrl={photoPickerFor ? (itemForms[photoPickerFor.itemId]?.image_url || "") : ""}
        onClose={() => setPhotoPickerFor(null)}
        onSelect={(url) => {
          const target = photoPickerFor
          setPhotoPickerFor(null)
          if (target) saveItemImage(target.sectionKey, target.itemId, url, "Trip photo chosen and saved")
        }}
      />
    </div>
  )
}

// ════════════════════════════════════════
//  FORMS (dynamic form builder — Tours website contact-style forms)
// ════════════════════════════════════════
const FIELD_TYPES = ["text", "email", "tel", "number", "date", "textarea", "select", "checkbox"]

// cf261126 contact-data (B7): form fields are linked to the contact field
// dictionary (GET /contacts/attributes). The websites send every field by its
// key and the backend maps it to the contact with the same normalisation as
// contactFieldKey() below (brevo_services contact_fields.normalize_key +
// KEY_ALIASES), so "firstName", "interestedIn" or "dateOfBirth" are linked.
const CONTACT_KEY_ALIASES = {
  firstname: "first_name", lastname: "last_name", surname: "last_name",
  e_mail: "email", email_address: "email",
  mobile: "phone", mobile_phone: "phone", phone_number: "phone", telephone: "phone",
  landline: "landline_phone",
  zip: "postal_code", zip_code: "postal_code", zipcode: "postal_code", postcode: "postal_code", post_code: "postal_code",
  dob: "date_of_birth", birth_date: "date_of_birth", birthdate: "date_of_birth", birthday: "date_of_birth",
  interested_in: "interests", favourite_destinations: "favorite_destinations", groupsize: "group_size",
  company_name: "company", jobtitle: "job_title",
  newsletter: "marketing_opt_in", subscribe_newsletter: "marketing_opt_in",
  newsletter_opt_in: "marketing_opt_in", marketing_consent: "marketing_opt_in",
}
const CONTACT_FIELD_GROUPS = [
  ["identity", "Identity & contact"],
  ["preferences", "Preferences & trip interest"],
  ["business", "Business & origin"],
  ["consent", "Consent"],
  ["custom", "Other fields"],
]
// Keys the website forms handle themselves (kept on the inquiry; the backend
// maps them to the contact where it applies, e.g. destination → favourite destinations).
const FORM_HANDLED_KEYS = new Set([
  "message", "destination", "date", "preferred_date", "inquiry_type", "form_type",
  "recaptcha_token", "privacy_consent", "consent", "terms",
])
const CONTACT_FIELD_KEY_RE = /^[a-z][a-z0-9_]{0,62}$/
const CONTACT_FIELD_TYPES = [
  ["text", "Text"],
  ["number", "Number"],
  ["date", "Date"],
  ["boolean", "Yes / No"],
  ["category", "List (one choice)"],
  ["multi", "List (several choices)"],
]

function contactFieldKey(name) {
  const key = String(name || "").trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()
  return CONTACT_KEY_ALIASES[key] || key
}

// The key a website form uses for a dictionary field (camelCase, like the
// fields the sites already know: firstName, groupSize, subscribeNewsletter).
// Forms the websites no longer show (kept for history / translations).
// Client 02/12 §1.3: the Passport comes with the Club membership — the old
// "passport" registration form is retired; people join through the Club form.
function retiredFormNote(formKey, t) {
  if (formKey === "passport") {
    return t(
      "content.passport_form_retired",
      "Retired — not shown on the website. The Artchitectours Passport is included with the Architecture Trips Club membership: people join through the Club membership form (Content → Architecture Trips CLUB Page). There is no separate passport registration."
    )
  }
  return null
}

function formKeyForContactField(key) {
  if (key === "marketing_opt_in") return "subscribeNewsletter"
  return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
}

function cmsTypeForContactField(attr) {
  const key = attr.key || attr.name
  if (key === "email") return "email"
  if (key === "phone" || key === "landline_phone") return "tel"
  switch (attr.type) {
    case "number": return "number"
    case "date": return "date"
    case "boolean": return "checkbox"
    case "category":
    case "multi": return (attr.options || []).length ? "select" : "text"
    default: return "text"
  }
}

function contactTypeForCmsField(fieldType) {
  return { number: "number", date: "date", checkbox: "boolean", select: "category" }[fieldType] || "text"
}

function snakeKeyFromLabel(label) {
  return String(label || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^[^a-z]+/, "")
    .replace(/_+$/g, "")
    .slice(0, 63)
}

const EMPTY_NEW_FIELD = { dbKey: "", name: "", label: "", field_type: "text", required: false, options: "" }

function FormsContent({ module, defaultFormKey }) {
  const { t } = useLanguage()
  const admin = isAdmin()
  const api = module === "trips" ? tripsCmsFormsApi : cmsFormsApi
  const [forms, setForms] = useState([])
  const [loading, setLoading] = useState(true)
  const [openForm, setOpenForm] = useState(null)
  const [opening, setOpening] = useState(false)
  const [fieldForms, setFieldForms] = useState({})
  const [savingFieldId, setSavingFieldId] = useState(null)
  const [addingField, setAddingField] = useState(false)
  const [newField, setNewField] = useState(EMPTY_NEW_FIELD)
  // Contact field dictionary (B7): the "Database field" list and the
  // inline "+ Add new field to database" form.
  const [dbFields, setDbFields] = useState([])
  const [dbFieldsLoaded, setDbFieldsLoaded] = useState(false)
  const [dbFieldsError, setDbFieldsError] = useState(null)
  const [newDbField, setNewDbField] = useState(null)
  const [linkingFieldId, setLinkingFieldId] = useState(null)
  const [toast, showToast, closeToast] = useToast()
  const [selectedLang, setSelectedLang] = useState("ENG")
  const [formMeta, setFormMeta] = useState({
    title: "",
    description: "",
    button_text: "",
    success_message: "",
  })
  const [savingFormMeta, setSavingFormMeta] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    api.listForms(selectedLang)
      .then(res => setForms(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setForms([]))
      .finally(() => setLoading(false))
  }, [api, selectedLang])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    setOpenForm(null)
    setSelectedLang("ENG")
  }, [module])

  const openFormEditor = (formKey) => {
    setOpening(true)
    api.getForm(formKey, selectedLang)
      .then(res => {
        setOpenForm(res)
        setFormMeta({
          title: res.title || "",
          description: res.description || "",
          button_text: res.button_text || "",
          success_message: res.success_message || "",
        })
        const initialFieldForms = {}
        res.fields.forEach(f => {
          initialFieldForms[f.id] = {
            label: f.label,
            field_type: f.field_type,
            required: f.required,
            options: f.options ? f.options.join("\n") : ""
          }
        })
        setFieldForms(initialFieldForms)
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setOpening(false))
  }

  const refreshOpenForm = () => { if (openForm) openFormEditor(openForm.form_key) }

  useEffect(() => {
    if (openForm) {
      openFormEditor(openForm.form_key)
    } else if (defaultFormKey) {
      openFormEditor(defaultFormKey)
    }
  }, [selectedLang, defaultFormKey])

  const handleSaveFormMeta = () => {
    if (!openForm) return
    setSavingFormMeta(true)
    api.updateForm(openForm.form_key, formMeta, selectedLang)
      .then((updated) => {
        showToast("Form content and translations saved")
        setOpenForm(p => ({ ...p, ...updated }))
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingFormMeta(false))
  }

  const updateFieldForm = (fieldId, key, value) => {
    setFieldForms(p => ({ ...p, [fieldId]: { ...p[fieldId], [key]: value } }))
  }

  const handleSaveField = (fieldId) => {
    const form = fieldForms[fieldId]
    setSavingFieldId(fieldId)
    const payload = {
      label: form.label,
      field_type: form.field_type,
      required: form.required,
      options: form.options ? form.options.split("\n").map(o => o.trim()).filter(Boolean) : null
    }
    api.updateField(openForm.form_key, fieldId, payload, selectedLang)
      .then(() => { showToast("Field updated"); refreshOpenForm() })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingFieldId(null))
  }

  const handleDeleteField = (fieldId) => {
    if (!window.confirm("Delete this field? This cannot be undone.")) return
    api.deleteField(openForm.form_key, fieldId)
      .then(() => { showToast("Field deleted"); refreshOpenForm() })
      .catch(e => showToast(e.message, false))
  }

  const handleMoveField = (fields, index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= fields.length) return
    const a = fields[index]
    const b = fields[targetIndex]
    Promise.all([
      api.updateField(openForm.form_key, a.id, { sort_order: b.sort_order }, selectedLang),
      api.updateField(openForm.form_key, b.id, { sort_order: a.sort_order }, selectedLang),
    ])
      .then(() => { refreshOpenForm() })
      .catch(e => showToast(e.message, false))
  }

  const loadDbFields = useCallback(() => (
    brevoContactsApi.listAttributes()
      .then(res => {
        const list = Array.isArray(res) ? res : res?.data || []
        setDbFields(list)
        setDbFieldsError(null)
        return list
      })
      .catch(e => {
        setDbFieldsError(e.message || "Request failed")
        return []
      })
      .finally(() => setDbFieldsLoaded(true))
  ), [])

  useEffect(() => { loadDbFields() }, [loadDbFields])

  const dbByKey = useMemo(() => Object.fromEntries(dbFields.map(a => [a.key || a.name, a])), [dbFields])
  const dbFieldLabel = (a) => t(`contactFields.${a.key || a.name}`, a.label || a.key || a.name)
  const usedFormKeys = useMemo(
    () => new Set((openForm?.fields || []).map(f => contactFieldKey(f.name))),
    [openForm],
  )

  // Choosing a database field fills in the form key, label, type and options.
  const chooseDbField = (value, list = dbFields) => {
    if (value === "" || value === "__form_only__") {
      setNewField(p => ({ ...p, dbKey: value, name: value === "" ? "" : p.name }))
      return
    }
    const attr = list.find(a => (a.key || a.name) === value)
    if (!attr) return
    setNewField(p => ({
      ...p,
      dbKey: value,
      name: formKeyForContactField(value),
      // The form being edited here is the English master form.
      label: attr.label || value,
      field_type: cmsTypeForContactField(attr),
      options: (attr.options || []).join("\n"),
    }))
  }

  const handleCreateDbField = () => {
    const f = newDbField || {}
    const label = (f.label || "").trim()
    const key = (f.key || "").trim()
    if (!label) {
      setNewDbField(p => ({ ...p, error: t("content.db_field_label_required", "Enter a label for the new field.") }))
      return
    }
    if (!CONTACT_FIELD_KEY_RE.test(key)) {
      setNewDbField(p => ({ ...p, error: t("content.db_field_key_invalid", "The key must be snake_case: lowercase letters, digits and _, starting with a letter.") }))
      return
    }
    if (dbByKey[key]) {
      setNewDbField(p => ({ ...p, error: t("content.db_field_exists", "This field already exists in the database. Choose it from the list.") }))
      return
    }
    const options = ["category", "multi"].includes(f.type)
      ? (f.options || "").split("\n").map(o => o.trim()).filter(Boolean)
      : []
    setNewDbField(p => ({ ...p, saving: true, error: null }))
    brevoContactsApi.createAttribute({ key, label, type: f.type || "text", field_group: "custom", options })
      .then(created => loadDbFields().then(list => {
        const createdKey = created?.key || created?.name || key
        setNewDbField(null)
        chooseDbField(createdKey, list.some(a => (a.key || a.name) === createdKey) ? list : [...list, created])
        showToast(t("content.db_field_created", "Field added to the contact database"))
      }))
      .catch(e => setNewDbField(p => ({ ...p, saving: false, error: e.message })))
  }

  // One-click "Add to database" for an existing free-text form key.
  const handleLinkField = (f) => {
    const key = contactFieldKey(f.name)
    if (!CONTACT_FIELD_KEY_RE.test(key)) {
      showToast(t("content.db_field_key_unusable", "This key can't be used as a database field. Delete the field and add it again from the Database field list."), false)
      return
    }
    const ff = fieldForms[f.id] || {}
    const fieldType = ff.field_type || f.field_type
    const options = fieldType === "select"
      ? (ff.options || "").split("\n").map(o => o.trim()).filter(Boolean)
      : []
    const label = selectedLang === "ENG" && (ff.label || f.label)
      ? (ff.label || f.label)
      : key.replace(/_/g, " ").replace(/^./, c => c.toUpperCase())
    setLinkingFieldId(f.id)
    brevoContactsApi.createAttribute({ key, label, type: contactTypeForCmsField(fieldType), field_group: "custom", options })
      .then(() => showToast(t("content.db_field_linked", "Field added to the contact database. Its answers are now saved on the contact.")))
      .catch(e => showToast(e.message, false))
      .finally(() => {
        setLinkingFieldId(null)
        loadDbFields()
      })
  }

  const handleAddField = () => {
    if (!newField.name || !newField.label) {
      showToast(newField.dbKey === "" && !newField.name
        ? t("content.db_field_required", "Choose a database field (or \"Form-only field\") and enter a label")
        : t("content.field_key_label_required", "Key and label are required"), false)
      return
    }
    if (usedFormKeys.has(contactFieldKey(newField.name))) {
      showToast(t("content.db_field_in_form_error", "This field is already in the form"), false)
      return
    }
    const { dbKey: _dbKey, options, ...rest } = newField
    const payload = { ...rest, sort_order: 999 }
    if (rest.field_type === "select" || rest.field_type === "content") {
      payload.options = (options || "").split("\n").map(o => o.trim()).filter(Boolean)
    }
    setAddingField(true)
    api.createField(openForm.form_key, payload, selectedLang)
      .then(() => {
        showToast("Field added")
        setNewField(EMPTY_NEW_FIELD)
        refreshOpenForm()
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setAddingField(false))
  }

  const renderDbLinkStatus = (f, fieldType) => {
    if (fieldType === "content") return null
    const key = contactFieldKey(f.name)
    const attr = dbByKey[key]
    const pill = { fontSize: "0.66rem", fontWeight: 700, padding: "2px 8px", borderRadius: 12, whiteSpace: "nowrap" }
    if (attr) {
      return (
        <span title={key} style={{ ...pill, background: C.greenBg, color: C.greenText }}>
          {t("content.db_linked", "Database")}: {dbFieldLabel(attr)}
        </span>
      )
    }
    if (FORM_HANDLED_KEYS.has(key)) {
      return <span style={{ ...pill, background: C.bg, color: C.muted, border: `1px solid ${C.border}` }}>{t("content.db_form_handled", "Handled by the website form")}</span>
    }
    if (!dbFieldsLoaded || dbFieldsError) return null
    return (
      <span style={{ ...pill, background: C.yellowBg, color: C.yellowText, display: "inline-flex", alignItems: "center", gap: 6 }}>
        {t("content.db_not_linked", "Not linked to database")}
        <button
          type="button"
          onClick={() => handleLinkField(f)}
          disabled={linkingFieldId === f.id}
          style={{ background: "none", border: "none", padding: 0, color: C.primary, fontWeight: 700, fontSize: "0.66rem", cursor: "pointer", textDecoration: "underline" }}
        >
          {linkingFieldId === f.id ? t("actions.saving", "Saving…") : t("content.db_add_to_database", "Add to database")}
        </button>
      </span>
    )
  }

  if (openForm) {
    return (
      <div>
        <Toast {...toast} onClose={closeToast} />
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <button onClick={() => setOpenForm(null)} style={{ background: "none", border: "none", color: C.primary, fontWeight: 700, display: "flex", alignItems: "center", gap: 4, cursor: "pointer", fontSize: "0.85rem" }}>
            &larr; {t("actions.back", "Back")}
          </button>
          <div style={{ width: 1, height: 16, background: C.border }} />
          <h2 style={{ fontSize: "1.1rem", fontWeight: 800, color: C.dark, margin: 0 }}>{openForm.title}</h2>
          <span style={{ fontSize: "0.68rem", fontWeight: 700, padding: "2px 8px", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, color: C.muted, textTransform: "uppercase" }}>
            {openForm.form_key}
          </span>
          {retiredFormNote(openForm.form_key, t) && (
            <span style={{ fontSize: "0.68rem", fontWeight: 700, padding: "2px 8px", background: "#FEF3C7", border: "1px solid #F59E0B", borderRadius: 12, color: "#92400E", textTransform: "uppercase" }}>
              {t("content.form_retired", "Retired")}
            </span>
          )}
        </div>
        {retiredFormNote(openForm.form_key, t) && (
          <div role="note" style={{ marginBottom: 20, padding: "10px 14px", background: "#FFFBEB", border: "1px solid #F59E0B", borderRadius: 8, color: "#92400E", fontSize: "0.8rem", lineHeight: 1.5 }}>
            {retiredFormNote(openForm.form_key, t)}
          </div>
        )}

        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 20 }}>
          <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
          <div style={{ display: "flex", gap: 6 }}>
            {(module === "tours"
              ? [
                  { code: "ENG", label: "English" },
                  { code: "ESP", label: "Spanish" },
                  { code: "FRA", label: "French" },
                  { code: "PORT", label: "Portuguese" },
                  { code: "CAT", label: "Catalan" }
                ]
              : [
                  { code: "ENG", label: "English" },
                  { code: "ESP", label: "Spanish" },
                  { code: "FRA", label: "French" }
                ]
            ).map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setSelectedLang(lang.code)}
                style={{
                  padding: "5px 12px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  transition: "background 0.2s",
                  background: selectedLang === lang.code ? C.primary : C.bg,
                  color: selectedLang === lang.code ? C.bg : C.muted
                }}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form Content & Translations Card */}
        <div style={{ ...s.card, maxWidth: 680, marginBottom: 24, borderLeft: `4px solid ${C.primary}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: C.dark, margin: 0 }}>
              Form Content, Labels &amp; Translations ({selectedLang})
            </h3>
            <span style={{ fontSize: "0.72rem", color: C.muted, fontWeight: 600 }}>
              {selectedLang === "ENG" ? "Master Content" : `Local Translation for ${selectedLang}`}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="Form Title / Heading">
              <input
                type="text"
                style={s.input}
                value={formMeta.title}
                onChange={e => setFormMeta(p => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Subscribe to our Newsletter"
              />
            </Field>

            <Field label="Intro / Description">
              <textarea
                style={{ ...s.textarea, minHeight: 70 }}
                value={formMeta.description}
                onChange={e => setFormMeta(p => ({ ...p, description: e.target.value }))}
                placeholder="e.g. Subscribe to our newsletter to receive the latest architecture trips..."
              />
            </Field>

            <Field label="Button / CTA Label">
              <input
                type="text"
                style={s.input}
                value={formMeta.button_text}
                onChange={e => setFormMeta(p => ({ ...p, button_text: e.target.value }))}
                placeholder="e.g. Newsletter"
              />
            </Field>

            <Field label="Success Message">
              <textarea
                style={{ ...s.textarea, minHeight: 60 }}
                value={formMeta.success_message}
                onChange={e => setFormMeta(p => ({ ...p, success_message: e.target.value }))}
                placeholder="e.g. Subscribed successfully! You will receive updates shortly."
              />
            </Field>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
              <button
                type="button"
                onClick={handleSaveFormMeta}
                disabled={savingFormMeta}
                style={{ ...s.btnPrimary, height: 36, fontSize: "0.78rem" }}
              >
                {savingFormMeta ? "Saving Content…" : `Save Form Content (${selectedLang})`}
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 680, marginBottom: 12 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: C.dark, margin: 0 }}>
            Form Fields &amp; Labels ({selectedLang})
          </h3>
          <span style={{ fontSize: "0.72rem", color: C.muted }}>
            {(openForm.fields || []).length} fields configured
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 680, marginBottom: 32 }}>
          {openForm.fields.map((f, idx) => {
            const fForm = fieldForms[f.id] || { label: "", field_type: "text", required: false, options: "" }
            const showOptions = ["select", "radio", "checkbox-group", "content"].includes(fForm.field_type)
            return (
              <div key={f.id} style={{ ...s.card, display: "flex", flexDirection: "column", gap: 12, borderLeft: `4px solid ${C.primary}` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 800, fontSize: "0.82rem", color: C.dark }}>{f.name}</span>
                    <span style={{ fontSize: "0.68rem", color: C.muted }}>({f.field_type})</span>
                    {renderDbLinkStatus(f, fForm.field_type)}
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button disabled={idx === 0} onClick={() => handleMoveField(openForm.fields, idx, -1)} style={{ background: "none", border: "none", padding: 4, cursor: "pointer", color: idx === 0 ? C.border : C.mid }}>&uarr;</button>
                    <button disabled={idx === openForm.fields.length - 1} onClick={() => handleMoveField(openForm.fields, idx, 1)} style={{ background: "none", border: "none", padding: 4, cursor: "pointer", color: idx === openForm.fields.length - 1 ? C.border : C.mid }}>&darr;</button>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <Field label={t("content.field_label", "Label")}>
                    <input type="text" style={s.input} value={fForm.label} onChange={e => updateFieldForm(f.id, "label", e.target.value)} />
                  </Field>
                  {selectedLang === "ENG" ? (
                    <Field label={t("content.field_type", "Type")}>
                      <select style={s.input} value={fForm.field_type} onChange={e => updateFieldForm(f.id, "field_type", e.target.value)}>
                        <option value="text">Text</option>
                        <option value="textarea">Text Area</option>
                        <option value="email">Email</option>
                        <option value="tel">Telephone / Phone</option>
                        <option value="number">Number</option>
                        <option value="date">Date</option>
                        <option value="select">Dropdown Select</option>
                        <option value="checkbox">Single Checkbox</option>
                        <option value="content">Text block (read-only)</option>
                      </select>
                    </Field>
                  ) : (
                    <Field label={t("content.field_type", "Type")}>
                      <input type="text" style={{ ...s.input, background: "#f5f5f7", color: C.muted }} value={fForm.field_type} disabled />
                    </Field>
                  )}
                </div>

                {showOptions && (
                  <Field label={fForm.field_type === "content"
                    ? t("content.text_block_lines", "Text lines (one per line — \"Term: text\" shows the term in bold, [Link text](url) makes a link)")
                    : t("content.options_one_per_line", "Options (one per line)")}>
                    <textarea
                      style={{ ...s.textarea, minHeight: fForm.field_type === "content" ? 140 : 60 }}
                      value={fForm.options}
                      onChange={e => updateFieldForm(f.id, "options", e.target.value)}
                      placeholder={fForm.field_type === "content" ? "Registrar: Arquitectura Lúdica S.L.\nMore information in [Legal Notice](/about)" : "e.g. Tours\nWorkshops"}
                    />
                  </Field>
                )}

                {selectedLang === "ENG" && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input type="checkbox" id={`req-${f.id}`} checked={fForm.required} onChange={e => updateFieldForm(f.id, "required", e.target.checked)} />
                    <label htmlFor={`req-${f.id}`} style={{ fontSize: "0.75rem", fontWeight: 600, color: C.mid }}>Required field</label>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                  <button onClick={() => handleDeleteField(f.id)} style={{ background: "none", border: "none", color: C.red, fontWeight: 700, fontSize: "0.75rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                  <button onClick={() => handleSaveField(f.id)} disabled={savingFieldId === f.id} style={{ ...s.btnPrimary, height: 32, fontSize: "0.72rem" }}>
                    {savingFieldId === f.id ? t("actions.saving", "Saving…") : t("actions.save", "Save Field")}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {selectedLang === "ENG" && (
          <div style={{ ...s.card, maxWidth: 680, background: "#f5f5f7", border: `1px dashed ${C.border}` }}>
            <h3 style={{ fontSize: "0.85rem", fontWeight: 800, color: C.dark, marginTop: 0, marginBottom: 6 }}>Add New Field</h3>
            <p style={{ fontSize: "0.72rem", color: C.muted, marginTop: 0, marginBottom: 12 }}>
              {t("content.db_field_hint", "Choose which contact field this question fills in. Answers are saved on the contact in Contacts.")}
            </p>
            <Field label={t("content.db_field", "Database field")}>
              <select style={s.input} value={newField.dbKey} onChange={e => chooseDbField(e.target.value)}>
                <option value="">{t("content.db_field_choose", "— Choose a contact field —")}</option>
                {CONTACT_FIELD_GROUPS.map(([group, groupLabel]) => {
                  const knownGroups = CONTACT_FIELD_GROUPS.map(g => g[0])
                  const list = dbFields.filter(a => (knownGroups.includes(a.field_group) ? a.field_group : "custom") === group)
                  if (!list.length) return null
                  return (
                    <optgroup key={group} label={t(`contactFields.group.${group}`, groupLabel)}>
                      {list.map(a => {
                        const key = a.key || a.name
                        const used = usedFormKeys.has(key)
                        return (
                          <option key={key} value={key} disabled={used}>
                            {dbFieldLabel(a)}{used ? ` (${t("content.db_field_in_form", "already in this form")})` : ""}
                          </option>
                        )
                      })}
                    </optgroup>
                  )
                })}
                <optgroup label={t("content.db_form_only_group", "Not saved on the contact")}>
                  <option value="__form_only__">{t("content.db_form_only", "Form-only field or text block (type a key)")}</option>
                </optgroup>
              </select>
            </Field>
            {dbFieldsError && (
              <div style={{ fontSize: "0.72rem", color: C.redText, marginTop: -12, marginBottom: 12 }}>
                {t("content.db_fields_error", "The contact fields could not be loaded")}: {dbFieldsError}
              </div>
            )}

            {!newDbField ? (
              <button
                type="button"
                onClick={() => setNewDbField({ label: "", key: "", keyTouched: false, type: "text", options: "", saving: false, error: null })}
                style={{ background: "none", border: "none", padding: 0, marginBottom: 16, color: C.primary, fontWeight: 700, fontSize: "0.75rem", cursor: "pointer" }}
              >
                + {t("content.db_add_new_field", "Add new field to database")}
              </button>
            ) : (
              <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14, marginBottom: 16 }}>
                <div style={{ fontSize: "0.78rem", fontWeight: 800, color: C.dark, marginBottom: 4 }}>
                  {t("content.db_new_field_title", "New field in the contact database")}
                </div>
                <p style={{ fontSize: "0.7rem", color: C.muted, marginTop: 0, marginBottom: 12 }}>
                  {t("content.db_new_field_hint", "Use this only for a new concept. The field is added to every contact (Contacts → Columns) and can be used in any form.")}
                </p>
                <Field label={t("content.field_label", "Label")}>
                  <input
                    type="text"
                    style={s.input}
                    value={newDbField.label}
                    placeholder="e.g. Dietary requirements"
                    onChange={e => {
                      const label = e.target.value
                      setNewDbField(p => ({ ...p, label, key: p.keyTouched ? p.key : snakeKeyFromLabel(label), error: null }))
                    }}
                  />
                </Field>
                <Field label={t("content.db_field_key", "Key")}>
                  <input
                    type="text"
                    style={{ ...s.input, fontFamily: "monospace" }}
                    value={newDbField.key}
                    placeholder="dietary_requirements"
                    onChange={e => setNewDbField(p => ({ ...p, key: e.target.value.toLowerCase(), keyTouched: true, error: null }))}
                  />
                </Field>
                <Field label={t("content.field_type", "Type")}>
                  <select style={s.input} value={newDbField.type} onChange={e => setNewDbField(p => ({ ...p, type: e.target.value }))}>
                    {CONTACT_FIELD_TYPES.map(([value, label]) => (
                      <option key={value} value={value}>{t(`contactFields.type.${value}`, label)}</option>
                    ))}
                  </select>
                </Field>
                {["category", "multi"].includes(newDbField.type) && (
                  <Field label={t("content.options_one_per_line", "Options (one per line)")}>
                    <textarea
                      style={{ ...s.textarea, minHeight: 60 }}
                      value={newDbField.options}
                      placeholder={"e.g. Vegetarian\nVegan"}
                      onChange={e => setNewDbField(p => ({ ...p, options: e.target.value }))}
                    />
                  </Field>
                )}
                {newDbField.error && (
                  <div style={{ fontSize: "0.72rem", color: C.redText, marginBottom: 10 }}>{newDbField.error}</div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  <button type="button" onClick={() => setNewDbField(null)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button>
                  <button type="button" onClick={handleCreateDbField} disabled={newDbField.saving} style={{ ...s.btnPrimary, height: 36, fontSize: "0.75rem" }}>
                    {newDbField.saving ? t("actions.saving", "Saving…") : t("content.db_create_field", "Create field and use it")}
                  </button>
                </div>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              <Field label={t("content.form_field_key", "Form key")}>
                <input
                  type="text"
                  style={newField.dbKey === "__form_only__" ? s.input : { ...s.input, background: "#f5f5f7", color: C.muted }}
                  value={newField.name}
                  disabled={newField.dbKey !== "__form_only__"}
                  placeholder={newField.dbKey === "__form_only__" ? "e.g. privacyNote" : ""}
                  onChange={e => setNewField(p => ({ ...p, name: e.target.value }))}
                />
              </Field>
              <Field label="Label (e.g. 'First name')">
                <input type="text" style={s.input} value={newField.label} onChange={e => setNewField(p => ({ ...p, label: e.target.value }))} />
              </Field>
            </div>
            {newField.dbKey === "__form_only__" && newField.field_type !== "content" && (
              <div style={{ fontSize: "0.72rem", color: C.yellowText, background: C.yellowBg, borderRadius: 6, padding: "8px 10px", marginBottom: 12 }}>
                {t("content.db_form_only_hint", "Not linked to the contact database: the answer is kept on the inquiry (and as an extra contact attribute). Use \"Add new field to database\" to make it a real contact field.")}
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12, alignItems: "center" }}>
              <Field label="Type">
                <select style={s.input} value={newField.field_type} onChange={e => setNewField(p => ({ ...p, field_type: e.target.value }))}>
                  <option value="text">Text</option>
                  <option value="textarea">Text Area</option>
                  <option value="email">Email</option>
                  <option value="tel">Telephone / Phone</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                  <option value="select">Dropdown Select</option>
                  <option value="checkbox">Single Checkbox</option>
                  <option value="content">Text block (read-only)</option>
                </select>
              </Field>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16 }}>
                <input type="checkbox" id="new-req" checked={newField.required} onChange={e => setNewField(p => ({ ...p, required: e.target.checked }))} />
                <label htmlFor="new-req" style={{ fontSize: "0.75rem", fontWeight: 600, color: C.mid }}>Required</label>
              </div>
            </div>
            {["select", "content"].includes(newField.field_type) && (
              <Field label={newField.field_type === "content"
                ? t("content.text_block_lines", "Text lines (one per line — \"Term: text\" shows the term in bold, [Link text](url) makes a link)")
                : t("content.options_one_per_line", "Options (one per line)")}>
                <textarea
                  style={{ ...s.textarea, minHeight: 60 }}
                  value={newField.options}
                  onChange={e => setNewField(p => ({ ...p, options: e.target.value }))}
                  placeholder={"e.g. Tours\nWorkshops"}
                />
              </Field>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={handleAddField} disabled={addingField} style={{ ...s.btnPrimary, height: 32, fontSize: "0.72rem" }}>
                {addingField ? "Adding…" : "Add Field"}
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.forms", "Forms")}
        subtitle={t("content.forms_subtitle", `Manage the fields shown on the ${module === "trips" ? "Trips" : "Tours"} website's contact-style forms — add, edit, reorder, or remove a field and it updates the live site immediately.`)}
      />

      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 20 }}>
        <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
        <div style={{ display: "flex", gap: 6 }}>
          {(module === "tours"
            ? [
                { code: "ENG", label: "English" },
                { code: "ESP", label: "Spanish" },
                { code: "FRA", label: "French" },
                { code: "PORT", label: "Portuguese" },
                { code: "CAT", label: "Catalan" }
              ]
            : [
                { code: "ENG", label: "English" },
                { code: "ESP", label: "Spanish" },
                { code: "FRA", label: "French" }
              ]
          ).map(lang => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setSelectedLang(lang.code)}
              style={{
                padding: "5px 12px",
                fontSize: "0.75rem",
                fontWeight: 700,
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                transition: "background 0.2s",
                background: selectedLang === lang.code ? C.primary : C.bg,
                color: selectedLang === lang.code ? C.bg : C.muted
              }}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 3 }}>{t("content.form_key", "FORM")}</div>
          <div style={{ flex: 2 }}>{t("content.fields_count", "FIELDS")}</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : forms.length === 0 ? (
          <EmptyState icon={ClipboardList} title={t("content.no_forms", "No forms yet")} subtitle={t("content.forms_seed_hint", "The contact form is seeded automatically the first time the backend starts.")} />
        ) : forms.map(f => (
          <div key={f.form_key} onClick={() => admin && openFormEditor(f.form_key)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>
              {f.title || f.form_key}
              {retiredFormNote(f.form_key, t) && (
                <span title={retiredFormNote(f.form_key, t)} style={{ marginLeft: 8, fontSize: "0.64rem", fontWeight: 700, padding: "1px 7px", background: "#FEF3C7", border: "1px solid #F59E0B", borderRadius: 10, color: "#92400E", textTransform: "uppercase", verticalAlign: "middle" }}>
                  {t("content.form_retired", "Retired")}
                </span>
              )}
            </div>
            <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{(f.fields || []).length} {t("content.fields", "fields")}</div>
          </div>
        ))}
      </div>

      <Modal
        show={!!openForm || opening}
        onClose={() => setOpenForm(null)}
        title={openForm ? `${openForm.title || openForm.form_key} — ${t("content.edit_fields", "Edit Fields")}` : t("actions.loading", "Loading…")}
      >
        {opening ? (
          <div style={{ padding: 20, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : openForm && (
          <>
            {(openForm.fields || []).map((field, idx) => {
              const ff = fieldForms[field.id] || { label: "", field_type: "text", required: false, options: "" }
              return (
                <div key={field.id} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: 12, marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                    <span style={{ fontSize: "0.72rem", color: C.subtle, fontFamily: "monospace", flex: 1 }}>{field.name}</span>
                    <button onClick={() => handleMoveField(openForm.fields, idx, -1)} disabled={idx === 0} style={s.btnIcon} title="Move up">↑</button>
                    <button onClick={() => handleMoveField(openForm.fields, idx, 1)} disabled={idx === openForm.fields.length - 1} style={s.btnIcon} title="Move down">↓</button>
                  </div>
                  <Field label={t("form.label", "Label")}>
                    <input type="text" style={s.input} value={ff.label} onChange={e => updateFieldForm(field.id, "label", e.target.value)} />
                  </Field>
                  <Field label={t("content.field_type", "Field Type")}>
                    <select style={{ ...s.input, cursor: "pointer" }} value={ff.field_type} onChange={e => updateFieldForm(field.id, "field_type", e.target.value)}>
                      {FIELD_TYPES.map(ft => <option key={ft} value={ft}>{ft}</option>)}
                    </select>
                  </Field>
                  {ff.field_type === "select" && (
                    <Field label={t("content.field_options", "Options (comma separated)")}>
                      <input type="text" style={s.input} value={ff.options} onChange={e => updateFieldForm(field.id, "options", e.target.value)} placeholder="Option A, Option B, Option C" />
                    </Field>
                  )}
                  <div style={s.checkboxRow}>
                    <input type="checkbox" id={`field-required-${field.id}`} checked={ff.required} onChange={e => updateFieldForm(field.id, "required", e.target.checked)} />
                    <label htmlFor={`field-required-${field.id}`} style={{ fontSize: "0.83rem", color: C.mid }}>{t("content.required_field", "Required")}</label>
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <button onClick={() => handleDeleteField(field.id)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.75rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                    <button onClick={() => handleSaveField(field.id)} disabled={savingFieldId === field.id} style={{ ...s.btnPrimary, height: 32, fontSize: "0.72rem" }}>
                      {savingFieldId === field.id ? t("actions.saving", "Saving…") : t("actions.save", "Save")}
                    </button>
                  </div>
                </div>
              )
            })}

            <div style={{ background: C.bg, borderRadius: 8, padding: 16, marginTop: 16 }}>
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: C.mid, marginBottom: 12 }}>{t("content.add_field", "Add a new field")}</div>
              <Field label={t("content.field_name", "Field name (no spaces)")}>
                <input type="text" style={s.input} value={newField.name} onChange={e => setNewField(p => ({ ...p, name: e.target.value }))} placeholder="e.g. companyName" />
              </Field>
              <Field label={t("form.label", "Label")}>
                <input type="text" style={s.input} value={newField.label} onChange={e => setNewField(p => ({ ...p, label: e.target.value }))} placeholder="e.g. Company Name" />
              </Field>
              <Field label={t("content.field_type", "Field Type")}>
                <select style={{ ...s.input, cursor: "pointer" }} value={newField.field_type} onChange={e => setNewField(p => ({ ...p, field_type: e.target.value }))}>
                  {FIELD_TYPES.map(ft => <option key={ft} value={ft}>{ft}</option>)}
                </select>
              </Field>
              <div style={s.checkboxRow}>
                <input type="checkbox" id="new-field-required" checked={newField.required} onChange={e => setNewField(p => ({ ...p, required: e.target.checked }))} />
                <label htmlFor="new-field-required" style={{ fontSize: "0.83rem", color: C.mid }}>{t("content.required_field", "Required")}</label>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button onClick={handleAddField} disabled={addingField} style={s.btnPrimary}>
                  {addingField ? t("actions.saving", "Adding…") : t("content.add_field", "Add Field")}
                </button>
              </div>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  BLOG POSTS
// ════════════════════════════════════════
function CalendarContent() {
  const [trips, setTrips] = useState([])
  const [tripsLoading, setTripsLoading] = useState(true)
  const [tours, setTours] = useState([])
  const [toursLoading, setToursLoading] = useState(true)

  const fetchTrips = useCallback(() => {
    setTripsLoading(true)
    websiteTripsApi.list()
      .then(rows => setTrips(Array.isArray(rows) ? rows : []))
      .catch(() => setTrips([]))
      .finally(() => setTripsLoading(false))
  }, [])

  const fetchTours = useCallback(() => {
    setToursLoading(true)
    toursApi.list(0, 500)
      .then(rows => setTours(Array.isArray(rows) ? rows : []))
      .catch(() => setTours([]))
      .finally(() => setToursLoading(false))
  }, [])

  useEffect(() => { fetchTrips() }, [fetchTrips])
  useEffect(() => { fetchTours() }, [fetchTours])

  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "calendar_event.created" || event_type === "calendar_event.deleted") {
        fetchTours()
      }
    })
    return unsubscribe
  }, [fetchTours])

  return (
    <CalendarSection
      trips={trips}
      tours={tours}
      loading={tripsLoading || toursLoading}
      onChange={() => { fetchTrips(); fetchTours() }}
    />
  )
}

// Blog posts of the Tours website = the full articles in we_travel.blog_posts
// (served at /we-travel/api/v1/cms/posts — what architectural-canvas renders at
// /blog/<slug>). Client feedback 23/11: this tab used to edit the legacy
// tours.blog_posts "link cards" (title + image + URL to the old WordPress
// site), which the website no longer shows, so edits here never reached it.
// Posts can be tagged with Tours cities (§5.3): a tagged post is listed in the
// "related articles" of that city page and of every tour page in that city.
const EMPTY_POST_FORM = { title: "", slug: "", body: "", excerpt: "", cover_image: "", is_published: true, categories: "", tags: "", cities: [] }

function slugifyPost(v) {
  return String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}

function splitCsv(v) {
  return String(v || "").split(",").map(x => x.trim()).filter(Boolean)
}

function PostsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [cityFilter, setCityFilter] = useState("")
  const [cities, setCities] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editPost, setEditPost] = useState(null)
  const [form, setForm] = useState(EMPTY_POST_FORM)
  const [citySearch, setCitySearch] = useState("")
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    contentApi.listPosts(0, 1000)
      .then(res => setPosts(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
    // City tags are linked to the Tours city records (sidebar Destinations → Destinations tab).
    toursApi.listDestinations()
      .then(list => setCities((list || [])
        .filter(d => d.slug && (d.destination_type === "tours" || d.destination_type === "both" || !d.destination_type))
        .sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => setCities([]))
  }, [load])

  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "blog_post.created" || event_type === "blog_post.updated" || event_type === "blog_post.deleted") load()
    })
    return unsubscribe
  }, [load])

  const cityBySlug = useMemo(() => new Map(cities.map(c => [c.slug, c])), [cities])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter(p => {
      if (cityFilter && !splitCsv(p.cities).includes(cityFilter)) return false
      if (!q) return true
      return (p.title || "").toLowerCase().includes(q) || (p.slug || "").toLowerCase().includes(q) || (p.categories || "").toLowerCase().includes(q)
    })
  }, [posts, query, cityFilter])

  const openCreate = () => { setForm(EMPTY_POST_FORM); setEditPost(null); setCitySearch(""); setShowModal(true) }
  const openEdit = (p) => {
    if (!admin) return
    setForm({
      title: p.title || "", slug: p.slug || "", body: p.body || "", excerpt: p.excerpt || "",
      cover_image: p.cover_image || "", is_published: p.is_published !== false,
      categories: p.categories || "", tags: p.tags || "", cities: splitCsv(p.cities),
    })
    setEditPost(p)
    setCitySearch("")
    setShowModal(true)
  }

  const handleSave = () => {
    const slug = editPost && form.slug === editPost.slug ? editPost.slug : slugifyPost(form.slug || form.title)
    if (!form.title.trim() || !slug || !form.body.trim()) {
      showToast("Title, URL slug and body are required", false)
      return
    }
    setSaving(true)
    const payload = {
      title: form.title.trim(), slug, body: form.body, excerpt: form.excerpt,
      cover_image: form.cover_image, is_published: form.is_published,
      categories: form.categories, tags: form.tags, cities: form.cities.join(","),
    }
    const req = editPost ? contentApi.updatePost(editPost.slug, payload) : contentApi.createPost(payload)
    req.then(() => { load(); setShowModal(false); showToast(editPost ? "Post updated" : "Post created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (p, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete blog post "${p.title}"? This cannot be undone.`)) return
    contentApi.deletePost(p.slug)
      .then(() => { load(); showToast("Blog post deleted") })
      .catch(err => showToast(err.message, false))
  }

  const toggleCity = (slug) => setForm(f => ({ ...f, cities: f.cities.includes(slug) ? f.cities.filter(c => c !== slug) : [...f.cities, slug] }))
  const cityOptions = cities.filter(c => !citySearch.trim() || `${c.name} ${c.country}`.toLowerCase().includes(citySearch.trim().toLowerCase()))

  return (
    <div style={{ maxWidth: 1000 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.posts", "Blog Posts")}
        subtitle="Articles published on the Tours website (/blog). Tag a post with one or more cities to show it in the recommended articles of that city page and of every tour page in that city."
        action={admin ? (
          <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>
            {Ico.plus()} {t("content.new_post", "New Post")}
          </button>
        ) : null}
      />

      <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <input style={{ ...s.input, flex: "1 1 260px" }} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search title, slug or category…" />
        <select style={{ ...s.input, flex: "0 1 240px", cursor: "pointer" }} value={cityFilter} onChange={e => setCityFilter(e.target.value)}>
          <option value="">All cities</option>
          {cities.map(c => <option key={c.slug} value={c.slug}>{c.name} ({c.country})</option>)}
        </select>
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 0.8 }}>COVER</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 2 }}>CITY TAGS</div>
          <div style={{ flex: 1.2 }}>{t("form.status", "STATUS")}</div>
          <div style={{ flex: 1.4 }}>{t("content.published", "PUBLISHED")}</div>
          <div style={{ flex: 0.8 }}></div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : visible.length === 0 ? (
          <EmptyState icon={Newspaper} title="No blog posts found" subtitle={admin ? "Create a post or change the search." : t("content.check_back_later", "Check back later.")} />
        ) : visible.map(p => (
          <div key={p.slug} onClick={() => openEdit(p)} style={{ display: "flex", alignItems: "center", padding: "10px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 0.8 }}>
              {p.cover_image ? <img src={p.cover_image} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }} /> : null}
            </div>
            <div style={{ flex: 3, minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: C.dark, fontSize: "0.86rem" }}>{p.title}</div>
              <div style={{ fontSize: "0.72rem", color: C.subtle, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>/blog/{p.slug}</div>
            </div>
            <div style={{ flex: 2, display: "flex", flexWrap: "wrap", gap: 4 }}>
              {splitCsv(p.cities).map(slug => <Badge key={slug} label={cityBySlug.get(slug)?.name || slug} color="blue" />)}
            </div>
            <div style={{ flex: 1.2 }}><Badge label={p.is_published ? "Published" : "Draft"} color={p.is_published ? "green" : "gray"} /></div>
            <div style={{ flex: 1.4, fontSize: "0.8rem", color: C.muted }}>{fmtDate(p.published_at)}</div>
            <div style={{ flex: 0.8, textAlign: "right" }}>
              {admin && <button onClick={(e) => handleDelete(p, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editPost ? "Edit Blog Post" : "New Blog Post"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editPost ? t("content.update_post", "Update Post") : t("content.create_post", "Create Post")}</button></>}
      >
        <Field label={t("form.title", "Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="How to read Seville through its architecture" />
        </Field>
        <Field label="URL slug (the post is published at /blog/<slug>)">
          <input type="text" style={s.input} value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder={slugifyPost(form.title) || "seville-architecture"} />
          {editPost && form.slug !== editPost.slug && (
            <div style={{ fontSize: "0.72rem", color: C.red, marginTop: 4 }}>Changing the slug changes the public URL; links to /blog/{editPost.slug} will stop working.</div>
          )}
        </Field>
        <Field label="City tags — Tours cities this post is about (several allowed)">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {form.cities.length === 0 && <span style={{ fontSize: "0.78rem", color: C.subtle }}>No city selected</span>}
            {form.cities.map(slug => (
              <button key={slug} type="button" onClick={() => toggleCity(slug)} style={{ border: `1px solid ${C.border}`, background: "#EFF6FF", color: "#1D4ED8", borderRadius: 999, padding: "3px 10px", fontSize: "0.76rem", cursor: "pointer" }}>
                {cityBySlug.get(slug)?.name || slug} <X size={12} style={{ verticalAlign: "-2px" }} />
              </button>
            ))}
          </div>
          <input type="text" style={s.input} value={citySearch} onChange={e => setCitySearch(e.target.value)} placeholder="Search a city…" />
          <div style={{ maxHeight: 160, overflowY: "auto", border: `1px solid ${C.border}`, borderRadius: 6, marginTop: 6 }}>
            {cityOptions.map(c => (
              <label key={c.slug} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", fontSize: "0.82rem", cursor: "pointer", borderBottom: `1px solid ${C.bg}` }}>
                <input type="checkbox" checked={form.cities.includes(c.slug)} onChange={() => toggleCity(c.slug)} />
                {c.name} <span style={{ color: C.subtle }}>({c.country})</span>
              </label>
            ))}
          </div>
        </Field>
        <Field label={t("content.excerpt", "Excerpt")}>
          <textarea style={{ ...s.textarea, minHeight: 70 }} value={form.excerpt} onChange={e => setForm(p => ({ ...p, excerpt: e.target.value }))} placeholder="Short summary shown in listings" />
        </Field>
        <Field label="Body (HTML allowed)">
          <textarea style={{ ...s.textarea, minHeight: 200, fontFamily: "monospace", fontSize: "0.78rem" }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Post content…" />
        </Field>
        <Field label={t("form.cover_image", "Cover Image")}>
          <ImageDropzone
            value={form.cover_image}
            module="tours"
            onChange={(val) => {
              if (val instanceof File) {
                setUploading(true)
                uploadsApi.upload(val)
                  .then(res => { setForm(p => ({ ...p, cover_image: res.url })); showToast("Image uploaded successfully") })
                  .catch(err => showToast(err.message || "Upload failed", false))
                  .finally(() => setUploading(false))
              } else {
                setForm(p => ({ ...p, cover_image: "" }))
              }
            }}
            uploading={uploading}
            label="Cover Image"
          />
        </Field>
        <Field label="Categories (comma separated — used for the blog filters)">
          <input type="text" style={s.input} value={form.categories} onChange={e => setForm(p => ({ ...p, categories: e.target.value }))} placeholder="Blog, Spain, Architecture" />
        </Field>
        <Field label={t("content.tags", "Tags")}>
          <input type="text" style={s.input} value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="seville, modernism (comma separated)" />
        </Field>
        <div style={s.checkboxRow}>
          <input type="checkbox" id="post-published" checked={form.is_published} onChange={e => setForm(p => ({ ...p, is_published: e.target.checked }))} />
          <label htmlFor="post-published" style={{ fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>{t("content.published_checkbox", "Published")}</label>
        </div>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  TOUR PACKAGES
// ════════════════════════════════════════
const EMPTY_PACKAGE_FORM = { duration: "", title: "", body: "" }

function PackagesContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editPackage, setEditPackage] = useState(null)
  const [form, setForm] = useState(EMPTY_PACKAGE_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    packagesApi.list()
      .then(res => setPackages(res?.data || []))
      .catch(() => setPackages([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  // Live updates: a tour package created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "tour_package.created" || event_type === "tour_package.updated" || event_type === "tour_package.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

  const openCreate = () => { setForm(EMPTY_PACKAGE_FORM); setEditPackage(null); setShowModal(true) }
  const openEdit = (p) => {
    if (!admin) return
    setForm({ duration: p.duration || "", title: p.title || "", body: p.body || "" })
    setEditPackage(p)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.duration.trim() || !form.title.trim() || !form.body.trim()) {
      showToast("Duration, title and description body are required", false)
      return
    }
    setSaving(true)
    const payload = { duration: form.duration.trim(), title: form.title.trim(), body: form.body.trim() }
    const p = editPackage ? packagesApi.update(editPackage.id, payload) : packagesApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editPackage ? "Package updated" : "Package created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (p, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete package "${p.title}"? This cannot be undone.`)) return
    packagesApi.delete(p.id)
      .then(() => { load(); showToast("Package deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.packages", "Tour Packages")}
        subtitle={t("content.packages_subtitle", "Manage 4-hour, 8-hour, 2-day, or 3-day tour package structures.")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_package", "New Package")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1.5 }}>{t("content.duration_code", "DURATION CODE")}</div>
          <div style={{ flex: 3.5 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 5 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : packages.length === 0 ? (
          <EmptyState icon={Package} title={t("content.no_packages", "No tour packages yet")} subtitle={admin ? t("content.create_first_package", "Create your first package to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : packages.map(p => (
          <div key={p.id} onClick={() => openEdit(p)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1.5, fontWeight: 700, color: C.primary, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.duration}</div>
            <div style={{ flex: 3.5, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{p.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(p, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editPackage ? t("content.edit_package", "Edit Package") : t("content.new_package", "New Package")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editPackage ? t("content.update_package", "Update Package") : t("content.create_package", "Create Package")}</button></>}
      >
        <Field label={t("content.duration_code_label", "Duration Code")}>
          <input type="text" style={s.input} value={form.duration} onChange={e => setForm(p => ({ ...p, duration: e.target.value }))} placeholder="e.g. 4H, 8H, 2D, 3D" />
        </Field>
        <Field label={t("form.title", "Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Half-Day Essentials" />
        </Field>
        <Field label={t("content.body_description_label", "Body Description")}>
          <textarea style={{ ...s.textarea, minHeight: 100 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Package details displayed on page..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  REVIEWS (Reviews section on the trips website)
// ════════════════════════════════════════
// Trips and Tours reviews are separate collections with separate editors:
// Trips → /site-reviews (TripsReviewsManager), Tours → tours reviewsApi.
function ReviewsContent({ module }) {
  return module === "trips" ? <TripsReviewsManager /> : <ToursReviewsContent />
}

function ToursReviewsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()

  const [toursReviews, setToursReviews] = useState([])
  const [toursLoading, setToursLoading] = useState(true)
  const [showToursModal, setShowToursModal] = useState(false)
  const [editToursReview, setEditToursReview] = useState(null)
  const [toursForm, setToursForm] = useState({ authorName: "", context: "Architectural Tour Barcelona", body: "" })
  const [savingTours, setSavingTours] = useState(false)

  const [toast, showToast, closeToast] = useToast()

  // Load Tours reviews
  const loadTours = useCallback(() => {
    setToursLoading(true)
    reviewsApi.list()
      .then(res => setToursReviews(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setToursReviews([]))
      .finally(() => setToursLoading(false))
  }, [])

  useEffect(() => {
    loadTours()
  }, [loadTours])

  // Live updates: a review created/edited/deleted by another admin refreshes
  // the list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "review.created" || event_type === "review.updated" || event_type === "review.deleted") {
        loadTours()
      }
    })
    return unsubscribe
  }, [loadTours])

  const openCreateTours = () => {
    setToursForm({ authorName: "", context: "Architectural Tour Barcelona", body: "" })
    setEditToursReview(null)
    setShowToursModal(true)
  }
  const openEditTours = (r) => {
    if (!admin) return
    setToursForm({ authorName: r.authorName || "", context: r.context || "", body: r.body || "" })
    setEditToursReview(r)
    setShowToursModal(true)
  }
  const handleSaveTours = () => {
    if (!toursForm.authorName.trim() || !toursForm.body.trim()) {
      showToast("Author name and review content are required", false)
      return
    }
    setSavingTours(true)
    const payload = { authorName: toursForm.authorName.trim(), context: toursForm.context.trim(), body: toursForm.body.trim() }
    const p = editToursReview ? reviewsApi.update(editToursReview.id, payload) : reviewsApi.create(payload)
    p.then(() => { loadTours(); setShowToursModal(false); showToast(editToursReview ? "Tour review updated" : "Tour review created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingTours(false))
  }
  const handleDeleteTours = (r, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete review by "${r.authorName}"? This cannot be undone.`)) return
    reviewsApi.delete(r.id)
      .then(() => { loadTours(); showToast("Tour review deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.reviews", "Reviews")}
        subtitle={t("content.reviews_subtitle", "Manage client reviews shown on the public Tours and Trips websites.")}
        action={admin ? (
          <button
            onClick={openCreateTours}
            style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}
          >
            {Ico.plus()} {t("content.new_tour_review", "New Tour Review")}
          </button>
        ) : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 3 }}>{t("content.author", "AUTHOR")}</div>
          <div style={{ flex: 3 }}>{t("content.context_tour", "CONTEXT / TOUR")}</div>
          <div style={{ flex: 5 }}>{t("content.content", "CONTENT")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {toursLoading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : toursReviews.length === 0 ? (
          <EmptyState icon={Star} title={t("content.no_tours_reviews", "No tour reviews yet")} subtitle={admin ? t("content.create_first_tour_review", "Create your first tour review to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : toursReviews.map(r => (
          <div key={r.id} onClick={() => openEditTours(r)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{r.authorName}</div>
            <div style={{ flex: 3, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{r.context}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{r.body}"</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDeleteTours(r, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Tours Review Modal */}
      <Modal show={showToursModal} onClose={() => setShowToursModal(false)} title={editToursReview ? t("content.edit_tour_review", "Edit Tour Review") : t("content.new_tour_review", "New Tour Review")}
        footer={<><button onClick={() => setShowToursModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSaveTours} disabled={savingTours} style={s.btnPrimary}>{savingTours ? t("actions.saving", "Saving…") : editToursReview ? t("content.update_review", "Update Review") : t("content.create_review", "Create Review")}</button></>}
      >
        <Field label={t("content.author_name_label", "Author Name")}>
          <input type="text" style={s.input} value={toursForm.authorName} onChange={e => setToursForm(p => ({ ...p, authorName: e.target.value }))} placeholder="e.g. John Doe" />
        </Field>
        <Field label={t("content.context_tour_label", "Context / Tour")}>
          <input type="text" style={s.input} value={toursForm.context} onChange={e => setToursForm(p => ({ ...p, context: e.target.value }))} placeholder="e.g. Architectural Tour Barcelona" />
        </Field>
        <Field label={t("content.review_content_label", "Review Content")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={toursForm.body} onChange={e => setToursForm(p => ({ ...p, body: e.target.value }))} placeholder="Review text…" />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  TESTIMONIALS
// ════════════════════════════════════════
const EMPTY_TESTIMONIAL_FORM = { tag: "workshops", quote: "", authorName: "" }

function TestimonialsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [testimonials, setTestimonials] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTestimonial, setEditTestimonial] = useState(null)
  const [form, setForm] = useState(EMPTY_TESTIMONIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    testimonialsApi.list()
      .then(res => setTestimonials(res?.data || []))
      .catch(() => setTestimonials([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  // Live updates: a testimonial created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "testimonial.created" || event_type === "testimonial.updated" || event_type === "testimonial.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

  const openCreate = () => { setForm(EMPTY_TESTIMONIAL_FORM); setEditTestimonial(null); setShowModal(true) }
  const openEdit = (t) => {
    if (!admin) return
    setForm({ tag: t.tag || "workshops", quote: t.quote || "", authorName: t.authorName || "" })
    setEditTestimonial(t)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.quote.trim() || !form.authorName.trim()) {
      showToast("Quote and Author Name are required", false)
      return
    }
    setSaving(true)
    const payload = { tag: form.tag, quote: form.quote.trim(), authorName: form.authorName.trim() }
    const p = editTestimonial ? testimonialsApi.update(editTestimonial.id, payload) : testimonialsApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editTestimonial ? "Testimonial updated" : "Testimonial created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (t, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete quote by "${t.authorName}"? This cannot be undone.`)) return
    testimonialsApi.delete(t.id)
      .then(() => { load(); showToast("Testimonial deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("content.testimonials_title", "Testimonials & Reviews")}
        subtitle={t("content.testimonials_subtitle", "Manage client review quotes shown on Workshops, Talks, and Event pages.")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_quote", "New Quote")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2 }}>{t("content.tag_section", "TAG / SECTION")}</div>
          <div style={{ flex: 3 }}>{t("content.author", "AUTHOR")}</div>
          <div style={{ flex: 5 }}>{t("content.quote_header", "QUOTE")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : testimonials.length === 0 ? (
          <EmptyState icon={MessageSquareQuote} title={t("content.no_testimonials", "No testimonials yet")} subtitle={admin ? t("content.create_first_quote", "Create your first quote to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : testimonials.map(item => (
          <div key={item.id} onClick={() => openEdit(item)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 2 }}><Badge label={item.tag} color={item.tag === "workshops" ? "purple" : item.tag === "talks" ? "blue" : "events"} /></div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{item.authorName}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{item.quote}"</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(item, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editTestimonial ? t("content.edit_testimonial", "Edit Testimonial") : t("content.new_testimonial", "New Testimonial")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editTestimonial ? t("content.update_testimonial", "Update Testimonial") : t("content.create_testimonial", "Create Testimonial")}</button></>}
      >
        <Field label={t("content.section_tag", "Section Tag")}>
          <select style={{ ...s.input, cursor: "pointer" }} value={form.tag} onChange={e => setForm(p => ({ ...p, tag: e.target.value }))}>
            <option value="workshops">{t("content.workshops", "Workshops")}</option>
            <option value="talks">{t("content.talks", "Talks")}</option>
            <option value="events">{t("content.events", "Events")}</option>
          </select>
        </Field>
        <Field label={t("content.author_name_label", "Author Name")}>
          <input type="text" style={s.input} value={form.authorName} onChange={e => setForm(p => ({ ...p, authorName: e.target.value }))} placeholder="e.g. Barcelona University Representative" />
        </Field>
        <Field label={t("content.quote_label", "Quote")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.quote} onChange={e => setForm(p => ({ ...p, quote: e.target.value }))} placeholder="Quote text..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  EVENT CATEGORIES CONTENT
// ════════════════════════════════════════
const EMPTY_CATEGORY_FORM = { title: "", body: "", sort_order: 0, image_urls: "" }

function EventCategoriesContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editCategory, setEditCategory] = useState(null)
  const [form, setForm] = useState(EMPTY_CATEGORY_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    eventCategoriesApi.list()
      .then(res => setCategories(res?.data || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_CATEGORY_FORM); setEditCategory(null); setShowModal(true) }
  const openEdit = (c) => {
    if (!admin) return
    setForm({ title: c.title || "", body: c.body || "", sort_order: c.sort_order || 0, image_urls: c.image_urls || "" })
    setEditCategory(c)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.title.trim() || !form.body.trim()) {
      showToast("Title and Body are required", false)
      return
    }
    setSaving(true)
    const payload = { title: form.title.trim(), body: form.body.trim(), sort_order: Number(form.sort_order || 0), image_urls: form.image_urls.trim() }
    const p = editCategory ? eventCategoriesApi.update(editCategory.id, payload) : eventCategoriesApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editCategory ? "Category updated" : "Category created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (c, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete category "${c.title}"? This cannot be undone.`)) return
    eventCategoriesApi.delete(c.id)
      .then(() => { load(); showToast("Category deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.event_categories", "Event Categories")}
        subtitle={t("content.event_categories_subtitle", "Manage categories shown on the Events page (Congresses, Conventions, Fairs, Seminars).")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_category", "New Category")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>{t("content.sort", "SORT")}</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 6 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : categories.length === 0 ? (
          <EmptyState icon={FolderOpen} title={t("content.no_categories", "No categories yet")} subtitle={admin ? t("content.create_first_category", "Create your first category to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : categories.map(c => (
          <div key={c.id} onClick={() => openEdit(c)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{c.sort_order}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{c.title}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{c.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(c, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editCategory ? t("content.edit_category", "Edit Category") : t("content.new_category", "New Category")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editCategory ? t("content.update_category", "Update Category") : t("content.create_category", "Create Category")}</button></>}
      >
        <Field label={t("content.category_title_label", "Category Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Congresses" />
        </Field>
        <Field label={t("content.sort_order_label", "Sort Order")}>
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label={t("form.description", "Description")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
        <Field label={t("content.image_urls_label", "Image URLs (comma-separated)")}>
          <textarea style={{ ...s.textarea, minHeight: 80 }} value={form.image_urls} onChange={e => setForm(p => ({ ...p, image_urls: e.target.value }))} placeholder="https://example.com/img1.jpg, https://example.com/img2.jpg" />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  EVENT OFFERS CONTENT
// ════════════════════════════════════════
const EMPTY_OFFER_FORM = { title: "", body: "", sort_order: 0 }

function EventOffersContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editOffer, setEditOffer] = useState(null)
  const [form, setForm] = useState(EMPTY_OFFER_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    eventOffersApi.list()
      .then(res => setOffers(res?.data || []))
      .catch(() => setOffers([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  // Live updates: an event offer created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "event_offer.created" || event_type === "event_offer.updated" || event_type === "event_offer.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

  const openCreate = () => { setForm(EMPTY_OFFER_FORM); setEditOffer(null); setShowModal(true) }
  const openEdit = (o) => {
    if (!admin) return
    setForm({ title: o.title || "", body: o.body || "", sort_order: o.sort_order || 0 })
    setEditOffer(o)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.title.trim() || !form.body.trim()) {
      showToast("Title and Body are required", false)
      return
    }
    setSaving(true)
    const payload = { title: form.title.trim(), body: form.body.trim(), sort_order: Number(form.sort_order || 0) }
    const p = editOffer ? eventOffersApi.update(editOffer.id, payload) : eventOffersApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editOffer ? "Offer updated" : "Offer created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (o, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete offer "${o.title}"? This cannot be undone.`)) return
    eventOffersApi.delete(o.id)
      .then(() => { load(); showToast("Offer deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.event_offers", "Event Offers")}
        subtitle={t("content.event_offers_subtitle", "Manage offer columns shown on the Events page (Congress Locations, Design-forward Hotels, Catering, etc.).")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_offer", "New Offer")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>{t("content.sort", "SORT")}</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 6 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : offers.length === 0 ? (
          <EmptyState icon={Gift} title={t("content.no_offers", "No offers yet")} subtitle={admin ? t("content.create_first_offer", "Create your first offer to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : offers.map(o => (
          <div key={o.id} onClick={() => openEdit(o)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{o.sort_order}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{o.title}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{o.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(o, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editOffer ? t("content.edit_offer", "Edit Offer") : t("content.new_offer", "New Offer")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editOffer ? t("content.update_offer", "Update Offer") : t("content.create_offer", "Create Offer")}</button></>}
      >
        <Field label={t("content.offer_title_label", "Offer Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Congress Locations" />
        </Field>
        <Field label={t("content.sort_order_label", "Sort Order")}>
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label={t("form.description", "Description")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  EVENT PROCESS STEPS CONTENT
// ════════════════════════════════════════
const EMPTY_STEP_FORM = { step_number: "", title: "", body: "", sort_order: 0 }

function EventStepsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [steps, setSteps] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editStep, setEditStep] = useState(null)
  const [form, setForm] = useState(EMPTY_STEP_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    eventProcessStepsApi.list()
      .then(res => setSteps(res?.data || []))
      .catch(() => setSteps([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_STEP_FORM); setEditStep(null); setShowModal(true) }
  const openEdit = (s) => {
    if (!admin) return
    setForm({ step_number: s.step_number || "", title: s.title || "", body: s.body || "", sort_order: s.sort_order || 0 })
    setEditStep(s)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.step_number.trim() || !form.title.trim() || !form.body.trim()) {
      showToast("Step Number, Title, and Body are required", false)
      return
    }
    setSaving(true)
    const payload = { step_number: form.step_number.trim(), title: form.title.trim(), body: form.body.trim(), sort_order: Number(form.sort_order || 0) }
    const p = editStep ? eventProcessStepsApi.update(editStep.id, payload) : eventProcessStepsApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editStep ? "Step updated" : "Step created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (s, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete step "${s.title}"? This cannot be undone.`)) return
    eventProcessStepsApi.delete(s.id)
      .then(() => { load(); showToast("Step deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.event_steps", "Event Process Steps")}
        subtitle={t("content.event_steps_subtitle", "Manage the 'How We Work' process flow steps shown on the Events page.")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_step", "New Step")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>{t("content.sort", "SORT")}</div>
          <div style={{ flex: 2 }}>{t("content.step_number_header", "STEP #")}</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 5 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : steps.length === 0 ? (
          <EmptyState icon={Footprints} title={t("content.no_steps", "No steps yet")} subtitle={admin ? t("content.create_first_step", "Create your first step to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : steps.map(step => (
          <div key={step.id} onClick={() => openEdit(step)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{step.sort_order}</div>
            <div style={{ flex: 2, fontWeight: 700, color: C.primary, fontSize: "0.875rem", fontFamily: "inherit" }}>{step.step_number}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{step.title}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{step.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(step, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editStep ? t("content.edit_step", "Edit Step") : t("content.new_step", "New Step")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editStep ? t("content.update_step", "Update Step") : t("content.create_step", "Create Step")}</button></>}
      >
        <Field label={t("content.step_number_label", "Step Number Label")}>
          <input type="text" style={s.input} value={form.step_number} onChange={e => setForm(p => ({ ...p, step_number: e.target.value }))} placeholder="e.g. 01" />
        </Field>
        <Field label={t("content.step_title_label", "Step Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Conceptualisation" />
        </Field>
        <Field label={t("content.sort_order_label", "Sort Order")}>
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label={t("form.description", "Description")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  COMPANY STATS CONTENT
// ════════════════════════════════════════
function StatsContent({ module }) {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [toursForm, setToursForm] = useState({ collaborators: 0, cities: 0, countries: 0, personsPerYear: 0, clients: 0 })
  const [tripsForm, setTripsForm] = useState({ countriesVisited: "", clientsPerYear: "" })
  const [loading, setLoading] = useState(true)
  const [savingTours, setSavingTours] = useState(false)
  const [savingTrips, setSavingTrips] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const loadStats = useCallback(() => {
    setLoading(true)
    Promise.all([
      statsApi.get().catch(() => ({})),
      siteStatsApi.get().catch(() => ({}))
    ]).then(([toursRes, tripsRes]) => {
      setToursForm({
        collaborators: toursRes.collaborators || 0,
        cities: toursRes.cities || 0,
        countries: toursRes.countries || 0,
        personsPerYear: toursRes.personsPerYear || 0,
        clients: toursRes.clients || 0,
      })
      setTripsForm({
        countriesVisited: tripsRes.countries_visited || "",
        clientsPerYear: tripsRes.clients_per_year || "",
      })
    }).catch(() => {
      showToast("Failed to load statistics", false)
    }).finally(() => {
      setLoading(false)
    })
  }, [showToast])

  useEffect(() => { loadStats() }, [loadStats])

  // Live updates: Tours Website Stats or Trips Website Stats edited by another
  // admin refreshes both instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "stats.updated") {
        loadStats()
      }
    })
    return unsubscribe
  }, [loadStats])

  const handleSaveTours = (e) => {
    e.preventDefault()
    if (!admin) return
    setSavingTours(true)
    statsApi.update({
      collaborators: Number(toursForm.collaborators || 0),
      cities: Number(toursForm.cities || 0),
      countries: Number(toursForm.countries || 0),
      personsPerYear: Number(toursForm.personsPerYear || 0),
      clients: Number(toursForm.clients || 0),
    })
      .then(() => showToast("Tours statistics updated successfully!"))
      .catch(e => showToast(e.message || "Failed to update Tours stats", false))
      .finally(() => setSavingTours(false))
  }

  const handleSaveTrips = (e) => {
    e.preventDefault()
    if (!admin) return
    setSavingTrips(true)
    siteStatsApi.update({
      countries_visited: tripsForm.countriesVisited,
      clients_per_year: tripsForm.clientsPerYear,
    })
      .then(() => showToast("Trips statistics updated successfully!"))
      .catch(e => showToast(e.message || "Failed to update Trips stats", false))
      .finally(() => setSavingTrips(false))
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>

  return (
    <div style={{ maxWidth: 800 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.stats", "Company Statistics")}
        subtitle={t("content.stats_subtitle", "Configure the statistics numbers displayed on the public Tours and Trips websites.")}
      />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: 24, alignItems: "start" }}>

        {/* Tours Stats Form */}
        {module === "tours" && <form onSubmit={handleSaveTours} style={s.card}>
          <h3 style={{ margin: "0 0 16px 0", fontSize: "1rem", fontWeight: 600, color: C.dark }}>{t("content.tours_stats_title", "Tours Website Stats")}</h3>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.76rem", color: C.muted }}>{t("content.tours_stats_subtitle", "Shown on the public tours website's About page.")}</p>
          
          <Field label={t("content.collaborators", "Collaborators")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.collaborators}
              onChange={e => setToursForm(p => ({ ...p, collaborators: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.cities", "Cities")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.cities}
              onChange={e => setToursForm(p => ({ ...p, cities: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.countries", "Countries")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.countries}
              onChange={e => setToursForm(p => ({ ...p, countries: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.persons_per_year", "Persons Per Year")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.personsPerYear}
              onChange={e => setToursForm(p => ({ ...p, personsPerYear: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.clients", "Clients")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.clients}
              onChange={e => setToursForm(p => ({ ...p, clients: e.target.value }))}
              required
            />
          </Field>

          {admin && (
            <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" disabled={savingTours} style={s.btnPrimary}>
                {savingTours ? t("actions.saving", "Saving…") : t("content.save_tours_stats", "Save Tours Stats")}
              </button>
            </div>
          )}
        </form>}

        {/* Trips Stats Form */}
        {module === "trips" && <form onSubmit={handleSaveTrips} style={s.card}>
          <h3 style={{ margin: "0 0 16px 0", fontSize: "1rem", fontWeight: 600, color: C.dark }}>{t("content.trips_stats_title", "Trips Website Stats")}</h3>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.76rem", color: C.muted }}>{t("content.trips_stats_subtitle", "Shown on the trips website's About page. Entered manually.")}</p>
          
          <Field label={t("content.countries_visited", "Countries Visited")}>
            <input
              type="text"
              style={s.input}
              disabled={!admin || savingTrips}
              value={tripsForm.countriesVisited}
              onChange={e => setTripsForm(p => ({ ...p, countriesVisited: e.target.value }))}
              placeholder="e.g. 50"
              required
            />
          </Field>
          <Field label={t("content.clients_per_year", "Clients Per Year")}>
            <input
              type="text"
              style={s.input}
              disabled={!admin || savingTrips}
              value={tripsForm.clientsPerYear}
              onChange={e => setTripsForm(p => ({ ...p, clientsPerYear: e.target.value }))}
              placeholder="e.g. 20,000"
              required
            />
          </Field>

          {admin && (
            <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" disabled={savingTrips} style={s.btnPrimary}>
                {savingTrips ? t("actions.saving", "Saving…") : t("content.save_trips_stats", "Save Trips Stats")}
              </button>
            </div>
          )}
        </form>}

      </div>
    </div>
  )
}

function PageGalleriesContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [galleries, setGalleries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editGallery, setEditGallery] = useState(null)
  const [form, setForm] = useState({ image_urls: "" })
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    pageGalleriesApi.list()
      .then(res => setGalleries(res?.data || []))
      .catch(() => setGalleries([]))
      .finally(() => setLoading(false))
  }, [])
  
  useEffect(() => { load() }, [load])

  const openEdit = (g) => {
    if (!admin) return
    setForm({ image_urls: g.image_urls || "" })
    setEditGallery(g)
    setShowModal(true)
  }

  const handleSave = () => {
    setSaving(true)
    const payload = { image_urls: form.image_urls.trim() }
    pageGalleriesApi.update(editGallery.page_slug, payload)
      .then(() => {
        showToast("Page gallery updated successfully!")
        setShowModal(false)
        load()
      })
      .catch(e => showToast(e.message || "Failed to save", false))
      .finally(() => setSaving(false))
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>

  return (
    <div>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.page_galleries", "Page Galleries")}
        subtitle={t("content.page_galleries_subtitle", "Manage multiple image URLs for different pages in the Tours portal.")}
      />

      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}`, background: C.bg }}>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>{t("content.page_slug", "Page Slug")}</th>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>{t("content.image_count", "Image Count")}</th>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>{t("content.urls_preview", "URLs Preview")}</th>
              {admin && <th style={{ width: 80, padding: "12px 16px" }}></th>}
            </tr>
          </thead>
          <tbody>
            {galleries.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: "32px 16px", textAlign: "center", color: C.muted, fontSize: "0.85rem" }}>
                  {t("content.no_page_galleries", "No page galleries found. Run seed.py to initialize.")}
                </td>
              </tr>
            ) : (
              galleries.map(g => (
                <tr key={g.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "16px", fontSize: "0.85rem", fontWeight: 600, color: C.dark }}>{g.page_slug}</td>
                  <td style={{ padding: "16px", fontSize: "0.85rem", color: C.mid }}>{g.images?.length || 0} {t("content.images_plural", "images")}</td>
                  <td style={{ padding: "16px", fontSize: "0.75rem", color: C.muted, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {g.image_urls || t("content.no_images_preview", "(No images)")}
                  </td>
                  {admin && (
                    <td style={{ padding: "16px", textAlign: "right" }}>
                      <button onClick={() => openEdit(g)} style={s.btnGhost}>{t("actions.edit", "Edit")}</button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && editGallery && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.4)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: C.white, width: "100%", maxWidth: 600, borderRadius: 12, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: C.dark, margin: 0 }}>
                {t("content.edit_gallery_title", "Edit Gallery:")} {editGallery.page_slug}
              </h3>
              <button onClick={() => setShowModal(false)} style={s.btnIcon}>{Ico.x()}</button>
            </div>
            
            <div style={{ padding: 24 }}>
              <Field label={t("content.image_urls_label", "Image URLs (comma-separated)")}>
                <textarea
                  style={{ ...s.textarea, height: 160 }}
                  placeholder="https://example.com/img1.jpg, https://example.com/img2.jpg"
                  value={form.image_urls}
                  onChange={e => setForm({ image_urls: e.target.value })}
                  disabled={saving}
                />
              </Field>
            </div>

            <div style={{ padding: "16px 24px", background: C.bg, borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button onClick={() => setShowModal(false)} disabled={saving} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button>
              <button onClick={handleSave} disabled={saving} style={s.btnPrimary}>
                {saving ? t("actions.saving", "Saving…") : t("content.save_gallery", "Save Gallery")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════
// ════════════════════════════════════════
//  DISCOUNTS & PROMOTION PASSWORDS
// ════════════════════════════════════════
function DiscountCreateModal({ show, onClose, onSave }) {
  const { t } = useLanguage()
  const [category, setCategory] = useState("discount") // "discount" | "promotion_password"
  const [code, setCode] = useState("")
  const [description, setDescription] = useState("")
  const [amountType, setAmountType] = useState("percent")
  const [value, setValue] = useState("")
  const [maxUses, setMaxUses] = useState("")
  const [validityType, setValidityType] = useState("always")
  const [validFrom, setValidFrom] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [daysBeforeStart, setDaysBeforeStart] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (show) {
      setCategory("discount")
      setCode(""); setDescription(""); setAmountType("percent"); setValue("0"); setMaxUses("")
      setValidityType("always"); setValidFrom(""); setExpiresAt(""); setDaysBeforeStart("")
    }
  }, [show])

  const canSave = code.trim().length > 0 && value !== "" && Number(value) >= 0

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    try {
      await onSave({
        category,
        description: description.trim() || null,
        code: code.trim().toUpperCase(),
        type: amountType,
        value: Number(value),
        max_uses: maxUses === "" ? null : Number(maxUses),
        validity_type: validityType,
        valid_from: validityType === "dates" && validFrom ? new Date(validFrom).toISOString() : null,
        expires_at: validityType === "dates" && expiresAt ? new Date(expiresAt).toISOString() : null,
        valid_before_days_from_trip_start: validityType === "trip_start" && daysBeforeStart !== "" ? Number(daysBeforeStart) : null,
      })
    } finally {
      setSaving(false)
    }
  }

  const isPromo = category === "promotion_password"

  return (
    <Modal
      show={show}
      onClose={onClose}
      title={isPromo ? "Create Promotion Password" : "Create Discount Code"}
      footer={
        <>
          <button
            onClick={onClose}
            style={{
              height: 38,
              padding: "0 18px",
              border: "1px solid #E5E7EB",
              borderRadius: 8,
              background: "#fff",
              color: "#374151",
              fontFamily: "inherit",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
            onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
            onMouseLeave={e => e.currentTarget.style.background = "#fff"}
          >
            {t("actions.cancel", "Cancel")}
          </button>
          <button
            onClick={handleSave}
            disabled={!canSave || saving}
            style={{
              height: 38,
              padding: "0 22px",
              border: "none",
              borderRadius: 8,
              background: isPromo ? "#D97706" : "#2563EB",
              color: "#fff",
              fontFamily: "inherit",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: canSave && !saving ? "pointer" : "not-allowed",
              opacity: canSave && !saving ? 1 : 0.5,
              boxShadow: canSave && !saving ? "0 1px 3px rgba(0, 0, 0, 0.2)" : "none",
              transition: "all 0.15s ease"
            }}
          >
            {saving ? t("actions.saving", "Saving…") : isPromo ? "Create Promotion Password" : "Create Discount Code"}
          </button>
        </>
      }
    >
      {/* Category selector */}
      <Field label="What would you like to create?">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button
            type="button"
            onClick={() => setCategory("discount")}
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              border: category === "discount" ? "2px solid #2563EB" : "1px solid #E5E7EB",
              background: category === "discount" ? "#EFF6FF" : "#fff",
              color: category === "discount" ? "#1E40AF" : "#4B5563",
              fontWeight: 700,
              fontSize: "0.82rem",
              fontFamily: "inherit",
              textAlign: "left",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: 2
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Tag size={14} /> Discount Code</span>
            <span style={{ fontSize: "0.7rem", fontWeight: 400, color: "#6B7280" }}>Public voucher / campaign</span>
          </button>

          <button
            type="button"
            onClick={() => setCategory("promotion_password")}
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              border: category === "promotion_password" ? "2px solid #D97706" : "1px solid #E5E7EB",
              background: category === "promotion_password" ? "#FEF3C7" : "#fff",
              color: category === "promotion_password" ? "#92400E" : "#4B5563",
              fontWeight: 700,
              fontSize: "0.82rem",
              fontFamily: "inherit",
              textAlign: "left",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: 2
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ShieldCheck size={14} /> Promotion Password</span>
            <span style={{ fontSize: "0.7rem", fontWeight: 400, color: "#6B7280" }}>Institutional / Partner code</span>
          </button>
        </div>
      </Field>

      <Field label={isPromo ? "Promotion Password / Code" : "Discount Code"}>
        <input
          type="text"
          style={{ ...s.input, textTransform: "uppercase", fontFamily: "monospace", letterSpacing: "0.05em", fontWeight: 700 }}
          value={code}
          onChange={e => setCode(e.target.value.slice(0, 24))}
          placeholder={isPromo ? "e.g. COAM2026 or RIBA-DELEGATION" : "e.g. SUMMER20"}
          maxLength={24}
        />
        <div style={{ fontSize: "0.68rem", color: C.subtle, marginTop: 4, textAlign: "right" }}>{code.length}/24</div>
      </Field>

      <Field label={isPromo ? "Organization / Partner / University (Optional Note)" : "Description / Campaign Note (Optional)"}>
        <input
          type="text"
          style={s.input}
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder={isPromo ? "e.g. Official College of Architects of Madrid (COAM)" : "e.g. Spring 2026 Earlybird Campaign"}
        />
      </Field>

      <Field label={isPromo ? "Price Discount for this Partner (Set 0 for access only)" : t("content.discount", "Discount")}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ display: "inline-flex", background: "#F3F4F6", padding: 3, borderRadius: 8, border: "1px solid #E5E7EB" }}>
            <button
              type="button"
              onClick={() => setAmountType("percent")}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                fontSize: "0.82rem",
                fontWeight: 600,
                fontFamily: "inherit",
                background: amountType === "percent" ? (isPromo ? "#D97706" : "#2563EB") : "transparent",
                color: amountType === "percent" ? "#fff" : "#4B5563",
                boxShadow: amountType === "percent" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
                transition: "all 0.15s ease"
              }}
            >
              % Percentage
            </button>
            <button
              type="button"
              onClick={() => setAmountType("amount")}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                fontSize: "0.82rem",
                fontWeight: 600,
                fontFamily: "inherit",
                background: amountType === "amount" ? (isPromo ? "#D97706" : "#2563EB") : "transparent",
                color: amountType === "amount" ? "#fff" : "#4B5563",
                boxShadow: amountType === "amount" ? "0 1px 2px rgba(0,0,0,0.1)" : "none",
                transition: "all 0.15s ease"
              }}
            >
              € Fixed Amount
            </button>
          </div>
          <input
            type="number"
            min={0}
            style={{ ...s.input, flex: 1 }}
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder={amountType === "percent" ? "% off" : "Amount off"}
          />
        </div>
      </Field>

      <Field label={t("content.usage_limit", "How often can this code be used?")}>
        <select style={s.input} value={maxUses === "" ? "unlimited" : "limited"} onChange={e => setMaxUses(e.target.value === "unlimited" ? "" : "1")}>
          <option value="unlimited">{t("content.unlimited", "Unlimited")}</option>
          <option value="limited">{t("content.limited_uses", "Limited number of uses")}</option>
        </select>
        {maxUses !== "" && (
          <input type="number" min={1} style={{ ...s.input, width: 140, marginTop: 10 }} value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="Max uses" />
        )}
      </Field>

      <Field label={t("content.validity", "When is the code valid?")}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[["always", "Always valid"], ["dates", "Specific dates"], ["trip_start", "Based on trip start date"]].map(([val, label]) => (
            <label key={val} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: C.mid, cursor: "pointer" }}>
              <input type="radio" checked={validityType === val} onChange={() => setValidityType(val)} />
              {label}
            </label>
          ))}
        </div>
        {validityType === "dates" && (
          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "0.68rem", color: C.subtle, marginBottom: 4 }}>From</div>
              <DateInput style={s.input} value={validFrom} onChange={e => setValidFrom(e.target.value)} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: "0.68rem", color: C.subtle, marginBottom: 4 }}>Until</div>
              <DateInput style={s.input} value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
            </div>
          </div>
        )}
        {validityType === "trip_start" && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: "0.68rem", color: C.subtle, marginBottom: 4 }}>Days before departure the code must be used by</div>
            <input type="number" min={0} style={{ ...s.input, width: 200 }} value={daysBeforeStart} onChange={e => setDaysBeforeStart(e.target.value)} placeholder="Days before trip start" />
          </div>
        )}
      </Field>
    </Modal>
  )
}

function DiscountsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [discounts, setDiscounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState("all") // "all" | "discount" | "promotion_password"
  const [showModal, setShowModal] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    paymentsApi.listGlobalDiscounts()
      .then(data => setDiscounts(Array.isArray(data) ? data : []))
      .catch(() => setDiscounts([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async (payload) => {
    try {
      await paymentsApi.createDiscount(payload)
      showToast(payload.category === "promotion_password" ? "Promotion password created" : "Discount code created")
      setShowModal(false)
      load()
    } catch (e) {
      showToast(e.message, false)
    }
  }

  const handleDelete = (d) => {
    const isPromo = d.category === "promotion_password"
    if (!window.confirm(`Delete ${isPromo ? "promotion password" : "discount code"} "${d.code}"? This cannot be undone.`)) return
    paymentsApi.deleteDiscount(d.id)
      .then(() => { showToast(isPromo ? "Promotion password deleted" : "Discount code deleted"); load() })
      .catch(e => showToast(e.message, false))
  }

  const describeValidity = (d) => {
    if (d.validity_type === "dates") {
      const from = d.valid_from ? fmtDate(d.valid_from) : "—"
      const to = d.expires_at ? fmtDate(d.expires_at) : "—"
      return `${from} – ${to}`
    }
    if (d.validity_type === "trip_start") {
      return d.valid_before_days_from_trip_start != null ? `${d.valid_before_days_from_trip_start}d before departure` : "Before trip start"
    }
    return "Always valid"
  }

  const filtered = discounts.filter(d => {
    if (filterCategory === "discount") return d.category !== "promotion_password"
    if (filterCategory === "promotion_password") return d.category === "promotion_password"
    return true
  })

  return (
    <div style={{ maxWidth: 1000 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Discounts & Promotion Passwords"
        subtitle="Create public discount codes and private institutional promotion passwords (COAM, RIBA, Universities, etc.)."
        action={
          admin && (
            <button
              onClick={() => setShowModal(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                height: 40,
                padding: "0 20px",
                border: "none",
                borderRadius: 8,
                background: "#2563EB",
                color: "#fff",
                fontFamily: "inherit",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(37, 99, 235, 0.2)",
                transition: "all 0.15s ease"
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#1D4ED8"}
              onMouseLeave={e => e.currentTarget.style.background = "#2563EB"}
            >
              {Ico.plus()} Create Code / Password
            </button>
          )
        }
      />

      {/* Category Filter Pills */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        {[
          { key: "all", label: `All (${discounts.length})` },
          { key: "discount", icon: Tag, label: `Discount Codes (${discounts.filter(d => d.category !== "promotion_password").length})` },
          { key: "promotion_password", icon: ShieldCheck, label: `Promotion Passwords (${discounts.filter(d => d.category === "promotion_password").length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilterCategory(tab.key)}
            style={{
              padding: "6px 14px",
              borderRadius: 20,
              border: filterCategory === tab.key ? "1px solid #2563EB" : "1px solid #E5E7EB",
              background: filterCategory === tab.key ? "#EFF6FF" : "#fff",
              color: filterCategory === tab.key ? "#1E40AF" : "#4B5563",
              fontWeight: 600,
              fontSize: "0.8rem",
              fontFamily: "inherit",
              cursor: "pointer",
              transition: "all 0.15s ease",
              display: "inline-flex",
              alignItems: "center",
              gap: 6
            }}
          >
            {tab.icon && <tab.icon size={14} />}
            {tab.label}
          </button>
        ))}
      </div>

      <div style={s.cardFlat}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Tag} title="No codes found" subtitle="Create your first discount code or promotion password." />
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase" }}>Type & Code</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase" }}>Organization / Note</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase" }}>Discount</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase" }}>Used</th>
                <th style={{ padding: "12px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase" }}>Validity</th>
                <th style={{ padding: "12px 16px" }} />
              </tr>
            </thead>
            <tbody>
              {filtered.map(d => {
                const isPromo = d.category === "promotion_password"
                return (
                  <tr key={d.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td style={{ padding: "16px" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                        <span style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "2px 8px",
                          borderRadius: 4,
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          background: isPromo ? "#FEF3C7" : "#EFF6FF",
                          color: isPromo ? "#92400E" : "#1E40AF",
                          border: isPromo ? "1px solid #FDE68A" : "1px solid #DBEAFE",
                        }}>
                          {isPromo ? <><ShieldCheck size={12} /> Promo Password</> : <><Tag size={12} /> Discount Code</>}
                        </span>
                        <span style={{
                          display: "inline-block",
                          padding: "4px 10px",
                          borderRadius: 6,
                          background: "#F3F4F6",
                          color: "#1F2937",
                          fontFamily: "monospace",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          letterSpacing: "0.04em",
                          border: "1px solid #E5E7EB"
                        }}>
                          {d.code}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: "16px", fontSize: "0.82rem", color: d.description ? C.dark : C.subtle }}>
                      {d.description || "—"}
                    </td>
                    <td style={{ padding: "16px" }}>
                      <span style={{
                        display: "inline-block",
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        background: Number(d.value) > 0 ? (d.type === "percent" ? "#EFF6FF" : "#ECFDF5") : "#F3F4F6",
                        color: Number(d.value) > 0 ? (d.type === "percent" ? "#1D4ED8" : "#047857") : "#6B7280"
                      }}>
                        {Number(d.value) > 0 ? (d.type === "percent" ? `${d.value}% off` : `€${d.value} off`) : "Access Only"}
                      </span>
                    </td>
                    <td style={{ padding: "16px", fontSize: "0.85rem", color: C.mid }}>{d.used_count}/{d.max_uses ?? "Unlimited"} used</td>
                    <td style={{ padding: "16px", fontSize: "0.85rem", color: C.mid }}>{describeValidity(d)}</td>
                    <td style={{ padding: "16px", textAlign: "right" }}>
                      {admin && (
                        <button
                          onClick={() => handleDelete(d)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 14px",
                            borderRadius: 6,
                            border: "1px solid #FEE2E2",
                            background: "#FEF2F2",
                            color: "#DC2626",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                            fontFamily: "inherit",
                            cursor: "pointer",
                            transition: "all 0.15s ease"
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = "#FEE2E2"
                            e.currentTarget.style.borderColor = "#FCA5A5"
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = "#FEF2F2"
                            e.currentTarget.style.borderColor = "#FEE2E2"
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <DiscountCreateModal show={showModal} onClose={() => setShowModal(false)} onSave={handleCreate} />
    </div>
  )
}

// ════════════════════════════════════════
//  MAIN PAGE
// ════════════════════════════════════════
export default function ContentPage() {
  const navigate = useNavigate()
  const { tab } = useParams()
  const { t } = useLanguage()
  const activeTab = tab === "hero-section" ? "home-page" : (tab || "home-page")

  const [storedModule, setModule] = useState(() => localStorage.getItem("artch.content_module") || "trips") // "trips" | "tours"
  // The tab in the URL wins over the remembered module: opening or refreshing a
  // Tours-only tab (e.g. /content/blog-page) while "trips" was remembered — or
  // the reverse — used to look the page up in the wrong config and crash to a
  // blank screen.
  const tabModules = TABS.find(tb => tb.id === activeTab)?.modules
  const module = tabModules && !tabModules.includes(storedModule) ? tabModules[0] : storedModule
  useEffect(() => {
    if (module !== storedModule) {
      setModule(module)
      localStorage.setItem("artch.content_module", module)
    }
  }, [module, storedModule])

  const visibleTabs = TABS.filter(tb => tb.modules.includes(module))

  const handleModuleChange = (nextModule) => {
    setModule(nextModule)
    localStorage.setItem("artch.content_module", nextModule)
    // If the current tab doesn't exist for the newly selected module, jump to Home Page.
    const stillValid = TABS.find(tb => tb.id === activeTab)?.modules.includes(nextModule)
    if (!stillValid) navigate("/content/home-page")
  }

  const renderContent = () => {
    const currentTab = TABS.find(tb => tb.id === activeTab)
    if (currentTab?.pageKey) {
      return <GenericPageContent module={module} pageKey={currentTab.pageKey} pageLabel={currentTab.label} />
    }
    switch (activeTab) {
      case "trip-menu": return <TripMenuContent module={module} />
      case "custom-pages": return <CustomPagesContent module={module} />
      case "calendar": return <CalendarContent />
      case "discounts": return <DiscountsContent />
      case "forms": return <FormsContent module={module} />
      case "newsletter-form": return <FormsContent module={module} defaultFormKey="newsletter" />
      case "posts": return <PostsContent />
      case "city-pages": return <CityPagesContent />
      case "packages": return <PackagesContent />
      case "reviews": return <ReviewsContent module={module} />
      case "testimonials": return <TestimonialsContent />
      case "event-categories": return <EventCategoriesContent />
      case "event-offers": return <EventOffersContent />
      case "event-steps": return <EventStepsContent />
      case "stats": return <StatsContent module={module} />
      case "page-galleries": return <PageGalleriesContent />
      case "news": return <NewsPage embed={true} />
      default: return null
    }
  }

  return (
    <DashboardShell>
      <div style={{ display: "flex", width: "100%", height: "calc(100vh - 64px)", background: "#F9FAFB", overflow: "hidden" }}>
        <aside style={{ width: 240, flexShrink: 0, background: C.white, borderRight: `1px solid ${C.border}`, padding: 24, boxSizing: "border-box", overflowY: "auto", height: "100%" }}>
          {/* Content Module dropdown — selects Trips or Tours; everything below
              (tabs shown + content within each tab) reacts to this. */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ ...s.label, marginBottom: 6 }}>{t("content.content_module", "Content Module")}</label>
            <select
              value={module}
              onChange={e => handleModuleChange(e.target.value)}
              style={{ ...s.input, height: 40, cursor: "pointer", fontWeight: 600, color: C.primary, borderColor: C.primary }}
            >
              <option value="trips">{t("content.trips_module", "Trips Website")}</option>
              <option value="tours">{t("content.tours_module", "Tours Website")}</option>
            </select>
          </div>

          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {visibleTabs.map(tab => {
              const active = activeTab === tab.id
              return (
                <li key={tab.id}>
                  <button onClick={() => navigate(`/content/${tab.id}`)} style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: 8,
                    fontFamily: "inherit",
                    fontSize: "0.82rem",
                    fontWeight: active ? 600 : 500,
                    color: active ? C.primary : C.mid,
                    background: active ? "#F3F4F6" : "transparent",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                  }}>
                    {t("nav." + tab.id.replace(/-/g, "_"), tab.label)}
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        <main style={{ flex: 1, minWidth: 0, padding: "32px 40px", overflowY: "auto", height: "100%" }}>
          {renderContent()}
        </main>
      </div>
    </DashboardShell>
  )
}
