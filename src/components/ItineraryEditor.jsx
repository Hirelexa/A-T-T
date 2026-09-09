import React, { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  X, Undo, Redo, Plus, Pencil, Trash2, ArrowUp, ArrowDown, 
  CornerDownLeft, ChevronLeft, Eye, Settings, Share2, Copy, Check, Eraser,
  Bed, Camera, Utensils, Car, Plane, Compass, Megaphone, Image, MousePointer, Search
} from "lucide-react"
import { itineraryDocsApi } from "../lib/api"
import { useLanguage } from "../i18n"

// Helper to get default sections
export const getDefaultSections = () => [
  {
    id: "sec-title",
    type: "title",
    title: "TITLE",
    subtitle: "Itinerary Cover",
    headline: "Welcome to your epic journey",
    image: "/heroes/hero-booking.jpg",
    items: []
  },
  {
    id: "sec-overview",
    type: "overview",
    title: "OVERVIEW",
    subtitle: "At a Glance",
    headline: "The overview list is auto-generated and includes an overview of sections you add to your itinerary."
  },
  {
    id: "sec-map",
    type: "map",
    title: "MAP",
    subtitle: "Route Visualizer",
    headline: "Explore the geographical route and key highlights of your journey.",
    locations: [
      { id: "loc-1", text: "Amsterdam, Netherlands" }
    ]
  },
  {
    id: "sec-day1",
    type: "content",
    title: "DAY 1",
    subtitle: "Arrival & Welcome",
    headline: "Kickstart your adventure with standard accommodations and welcome activities.",
    image: "/heroes/hero-booking.jpg",
    items: []
  },
  {
    id: "sec-whats-included",
    type: "whatsIncluded",
    title: "WHAT'S INCLUDED",
    subtitle: "Costs, Inclusions & Exclusions",
    headline: "Review what is included in your booking cost and what is excluded.",
    inclusions: [
      { id: "inc-1", text: "Accommodation on a Bed and Breakfast Basis" },
      { id: "inc-2", text: "Airport Transfers" }
    ],
    exclusions: [
      { id: "exc-1", text: "International Flights" },
      { id: "exc-2", text: "Travel Insurance" }
    ],
    items: []
  },
  {
    id: "sec-pricing",
    type: "pricing",
    title: "PRICING",
    subtitle: "Trip connected rates",
    headline: "This section is auto-generated, based on the connected trip. Connect your trip.",
    items: []
  },
  {
    id: "sec-about-us",
    type: "aboutUs",
    title: "ABOUT US",
    subtitle: "Who we are",
    headline: "Learn more about the architects and guides hosting your tour.",
    items: []
  }
]

const ALL_ICONS_BY_CATEGORY = {
  Activity: [
    { name: "camera", label: "📷" },
    { name: "binoculars", label: "🔭" },
    { name: "ticket", label: "🎫" },
    { name: "bicycle", label: "🚲" },
    { name: "users", label: "👥" },
    { name: "ski", label: "🎿" },
    { name: "attraction", label: "🏛️" },
    { name: "graduation", label: "🎓" },
    { name: "golf", label: "⛳" },
    { name: "pray", label: "🙏" },
    { name: "music", label: "🎵" },
    { name: "soccer", label: "⚽" },
    { name: "football", label: "🏈" },
    { name: "hiking", label: "🥾" },
    { name: "mountain", label: "🏔️" },
    { name: "chef", label: "🧑‍🍳" },
    { name: "yoga", label: "🧘" },
    { name: "spa", label: "🧴" },
    { name: "beach", label: "🏖️" },
    { name: "swimming", label: "🏊" },
    { name: "snorkeling", label: "🤿" },
    { name: "surfing", label: "🏄" },
    { name: "kayaking", label: "🛶" },
    { name: "boat", label: "⛵" },
    { name: "leaf", label: "🍃" },
    { name: "sledding", label: "🛷" },
    { name: "campfire", label: "🔥" },
    { name: "palette", label: "🎨" },
    { name: "dumbbell", label: "🏋️" },
    { name: "archery", label: "🏹" },
    { name: "horse", label: "🐎" },
    { name: "running", label: "🏃" }
  ],
  General: [
    { name: "compass", label: "🧭" },
    { name: "book", label: "📖" },
    { name: "location", label: "📍" },
    { name: "weather", label: "☁️" },
    { name: "check", label: "✔️" },
    { name: "x", label: "❌" },
    { name: "info", label: "ℹ️" },
    { name: "warning", label: "⚠️" },
    { name: "megaphone", label: "📢" },
    { name: "lightbulb", label: "💡" },
    { name: "userCircle", label: "👤" },
    { name: "accessibility", label: "♿" },
    { name: "mail", label: "✉️" },
    { name: "facebook", label: "ⓕ" },
    { name: "instagram", label: "📸" },
    { name: "whatsapp", label: "💬" }
  ],
  Accommodation: [
    { name: "bed", label: "🛏️" },
    { name: "home", label: "🏠" },
    { name: "building", label: "🏢" },
    { name: "tent", label: "⛺" }
  ],
  Meal: [
    { name: "utensils", label: "🍴" },
    { name: "riceBowl", label: "🥣" },
    { name: "coffee", label: "☕" },
    { name: "wine", label: "🍷" },
    { name: "cocktail", label: "🍸" },
    { name: "beer", label: "🍺" },
    { name: "pizza", label: "🍕" },
    { name: "burger", label: "🍔" }
  ],
  Transport: [
    { name: "car", label: "🚗" },
    { name: "bus", label: "🚌" },
    { name: "train", label: "🚆" },
    { name: "ship", label: "🚢" },
    { name: "taxi", label: "🚕" },
    { name: "motorcycle", label: "🏍️" },
    { name: "helicopter", label: "🚁" },
    { name: "path", label: "〰️" }
  ],
  Flight: [
    { name: "airplane", label: "✈️" },
    { name: "takeoff", label: "🛫" },
    { name: "landing", label: "🬛" },
    { name: "globe", label: "🌐" }
  ]
}

export default function ItineraryEditor({ itinerary, onClose, currentUser }) {
  const { t } = useLanguage()

  // Parse initial sections
  const getInitialSections = useCallback(() => {
    try {
      if (itinerary.description) {
        const parsed = JSON.parse(itinerary.description)
        if (Array.isArray(parsed)) return parsed
      }
    } catch (e) {
      console.warn("No serialized itinerary sections found, generating default sections.")
    }
    return getDefaultSections()
  }, [itinerary])

  const [sections, setSections] = useState(getInitialSections)
  const [title, setTitle] = useState(itinerary.name || "Untitled Itinerary")
  const [activeTab, setActiveTab] = useState("itinerary") // "outline" or "itinerary"
  const [saveStatus, setSaveStatus] = useState("Saved") // "Saving..." or "Saved"

  // Active editors
  const [editingSection, setEditingSection] = useState(null) // section object
  const [editingItemSectionId, setEditingItemSectionId] = useState(null)
  const [editingItemIndex, setEditingItemIndex] = useState(null) // index inside section.items
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false)
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false)

  useEffect(() => {
    if (window.location.search.includes("print=true")) {
      const timer = setTimeout(() => {
        window.print()
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [])
  const [isMoreIconsOpen, setIsMoreIconsOpen] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const res = await itineraryDocsApi.upload(file)
      if (res && res.url) {
        // Find which section is being edited and update it
        const targetId = editingSection?.id
        if (targetId) {
          const nextSections = sections.map(s => s.id === targetId ? { ...s, image: res.url } : s)
          updateState(nextSections)
          setEditingSection(prev => ({ ...prev, image: res.url }))
        }
      }
    } catch (err) {
      console.error("Image upload failed:", err)
      alert("Failed to upload image. Please try again.")
    } finally {
      setUploadingImage(false)
    }
  }

  // Undo/Redo history
  const [history, setHistory] = useState([[getInitialSections(), itinerary.name || "Untitled Itinerary"]])
  const [historyIndex, setHistoryIndex] = useState(0)

  const updateState = (nextSections, nextTitle = title) => {
    setSections(nextSections)
    setTitle(nextTitle)

    const nextHistory = history.slice(0, historyIndex + 1)
    nextHistory.push([nextSections, nextTitle])
    setHistory(nextHistory)
    setHistoryIndex(nextHistory.length - 1)

    // Trigger auto-save
    autoSave(nextSections, nextTitle)
  }

  const undo = () => {
    if (historyIndex > 0) {
      const idx = historyIndex - 1
      setHistoryIndex(idx)
      setSections(history[idx][0])
      setTitle(history[idx][1])
      autoSave(history[idx][0], history[idx][1])
    }
  }

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const idx = historyIndex + 1
      setHistoryIndex(idx)
      setSections(history[idx][0])
      setTitle(history[idx][1])
      autoSave(history[idx][0], history[idx][1])
    }
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      const isUndo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey;
      const isRedoShift = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.shiftKey;
      const isRedoY = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y";

      if (isUndo) {
        e.preventDefault();
        undo();
      } else if (isRedoShift || isRedoY) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [historyIndex, history])

  // Debounced auto-save
  const timerRef = useRef(null)
  const autoSave = (updatedSections, updatedTitle) => {
    setSaveStatus("Saving...")
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      try {
        const payload = {
          name: updatedTitle,
          description: JSON.stringify(updatedSections)
        }
        await itineraryDocsApi.update(itinerary.id, payload)
        setSaveStatus("Saved")
      } catch (e) {
        console.error("Auto-save failed:", e)
        setSaveStatus("Error")
      }
    }, 1000)
  }

  // Section Operations
  const addSection = (sectionType) => {
    const defaultSec = {
      id: "sec-" + Math.random().toString(36).substring(2, 9),
      type: sectionType,
      title: sectionType === "map" ? "MAP" : "NEW SECTION",
      subtitle: "Enter subtitle",
      headline: "Enter headline",
      image: "/heroes/hero-booking.jpg",
      items: []
    }
    if (sectionType === "map") {
      defaultSec.locations = [{ id: "loc-" + Math.random().toString(36).substring(2, 9), text: "New Location" }]
    }
    updateState([...sections, defaultSec])
    setIsAddSectionModalOpen(false)
  }

  const duplicateSection = (sec) => {
    const duplicated = {
      ...sec,
      id: "sec-" + Math.random().toString(36).substring(2, 9),
      title: `${sec.title} Copy`,
      items: (sec.items || []).map(item => ({
        ...item,
        id: "item-" + Math.random().toString(36).substring(2, 9)
      }))
    }
    const idx = sections.findIndex(s => s.id === sec.id)
    const nextSections = [...sections]
    nextSections.splice(idx + 1, 0, duplicated)
    updateState(nextSections)
  }

  const deleteSection = (secId) => {
    if (confirm("Are you sure you want to delete this section?")) {
      updateState(sections.filter(s => s.id !== secId))
      if (editingSection?.id === secId) setEditingSection(null)
    }
  }

  const moveSection = (idx, dir) => {
    const nextSections = [...sections]
    const targetIdx = idx + dir
    if (targetIdx < 0 || targetIdx >= nextSections.length) return
    const temp = nextSections[idx]
    nextSections[idx] = nextSections[targetIdx]
    nextSections[targetIdx] = temp
    updateState(nextSections)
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
      title: itemType.charAt(0).toUpperCase() + itemType.slice(1),
      icon: getDefaultIconForType(itemType),
      description: "",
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
      highlightText: "",
      linkTitle: "",
      linkUrl: ""
    }

    const nextSections = sections.map(sec => {
      if (sec.id === editingItemSectionId) {
        return { ...sec, items: [...(sec.items || []), newItem] }
      }
      return sec
    })
    updateState(nextSections)
    const targetSec = nextSections.find(s => s.id === editingItemSectionId)
    setEditingItemIndex((targetSec.items || []).length - 1)
    setIsAddItemModalOpen(false)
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
  ]

  const getSelectableIconsForType = (itemType) => {
    switch (itemType) {
      case "accommodation":
        return [
          { name: "bed", label: "🛏️" },
          { name: "home", label: "🏠" },
          { name: "building", label: "🏢" },
          { name: "tent", label: "⛺" }
        ]
      case "activity":
        return [
          { name: "camera", label: "📷" },
          { name: "binoculars", label: "🔭" },
          { name: "ticket", label: "🎫" },
          { name: "bicycle", label: "🚲" },
          { name: "group", label: "👥" },
          { name: "ski", label: "🎿" },
          { name: "attraction", label: "🏛️" }
        ]
      case "meal":
        return [
          { name: "utensils", label: "🍴" },
          { name: "food", label: "🍔" },
          { name: "riceBowl", label: "🥣" },
          { name: "wine", label: "🍷" },
          { name: "glass", label: "🍸" },
          { name: "beer", label: "🍺" },
          { name: "pizza", label: "🍕" }
        ]
      case "transport":
        return [
          { name: "car", label: "🚗" },
          { name: "bus", label: "🚌" },
          { name: "train", label: "🚆" },
          { name: "boat", label: "🚢" },
          { name: "taxi", label: "🚕" },
          { name: "motorcycle", label: "🏍️" }
        ]
      case "flight":
        return [
          { name: "airplane", label: "✈️" },
          { name: "takeoff", label: "🛫" },
          { name: "landing", label: "🬛" },
          { name: "globe", label: "🌐" }
        ]
      case "information":
        return [
          { name: "compass", label: "🧭" },
          { name: "book", label: "📖" },
          { name: "location", label: "📍" },
          { name: "weather", label: "☁️" },
          { name: "check", label: "✔️" },
          { name: "x", label: "❌" },
          { name: "info", label: "ℹ️" }
        ]
      case "highlight":
        return [
          { name: "megaphone", label: "📢" },
          { name: "lightbulb", label: "💡" },
          { name: "info", label: "ℹ️" },
          { name: "check", label: "✔️" },
          { name: "warning", label: "⚠️" }
        ]
      default:
        return []
    }
  }

  const getDefaultIconForType = (itemType) => {
    const list = getSelectableIconsForType(itemType)
    return list.length > 0 ? list[0].name : "info"
  }

  const getIconEmoji = (name) => {
    const mapping = {
      bed: "🛏️", home: "🏠", building: "🏢", tent: "⛺",
      camera: "📷", binoculars: "🔭", ticket: "🎫", bicycle: "🚲", group: "👥", ski: "🎿", attraction: "🏛️",
      utensils: "🍴", food: "🍔", coffee: "☕", wine: "🍷", glass: "🍸", beer: "🍺", pizza: "🍕",
      car: "🚗", bus: "🚌", train: "🚆", boat: "🚢", taxi: "🚕", motorcycle: "🏍️",
      airplane: "✈️", takeoff: "🛫", landing: "🬛", globe: "🌐",
      compass: "🧭", book: "📖", location: "📍", weather: "☁️", check: "✔️", x: "❌", info: "ℹ️",
      megaphone: "📢", lightbulb: "💡", warning: "⚠️",
      pricing: "🏷️"
    }
    return mapping[name] || name
  }

  // Styles
  const sidebarInputStyle = {
    width: "100%", height: 42, padding: "0 14px", border: "1.5px solid #E5E7EB",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.88rem", color: "#374151",
    outline: "none", background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
  }

  const fieldLabelStyle = {
    display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#4B5563", marginBottom: 6
  }

  const twoColGridStyle = {
    display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12
  }

  const hideToggleStyle = {
    float: "right", color: "#2563EB", cursor: "pointer", fontSize: "0.72rem", fontWeight: 500
  }

  const searchBtnStyle = {
    width: "100%", height: 40, border: "1.5px solid #E5E7EB", borderRadius: 8,
    background: "#F9FAFB", color: "#374151", fontWeight: 600, fontSize: "0.85rem",
    cursor: "pointer", outline: "none", display: "flex", alignItems: "center", justifyContent: "center",
    transition: "background 0.2s"
  }

  const iconBtnStyle = {
    width: 32, height: 32, borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff",
    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
    color: "#6B7280", transition: "background 0.2s"
  }

  const renderDescriptionContent = (text, title = "") => {
    if (!text) return null
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean)
    const isBulleted = lines.some(l => l.startsWith("•") || l.startsWith("-") || l.startsWith("*"))
    const isList = isBulleted || title.toLowerCase().includes("inclusion") || title.toLowerCase().includes("exclusion")
    
    if (isList) {
      return (
        <ul style={{ margin: 0, paddingLeft: 20, color: "#4B5563", lineHeight: 1.7, fontFamily: "inherit" }}>
          {lines.map((line, i) => {
            const cleanLine = line.replace(/^[•\-\*]\s*/, "")
            return <li key={i} style={{ marginBottom: 6 }}>{cleanLine}</li>
          })}
        </ul>
      )
    }
    return <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, color: "#4B5563" }}>{text}</div>
  }

  const renderDynamicPreview = (item) => {
    switch (item.type) {
      case "accommodation":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {item.address && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}>📍 {item.address}</div>}
            {item.roomType && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}>🏨 Room type: {item.roomType}</div>}
            <div style={twoColGridStyle}>
              {!item.checkInHideDate && item.checkInDate && (
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>▶ Check in: {item.checkInDate} {item.checkInTime ? `@ ${item.checkInTime}` : ""}</div>
              )}
              {!item.checkOutHideDate && item.checkOutDate && (
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>◀ Check out: {item.checkOutDate} {item.checkOutTime ? `@ ${item.checkOutTime}` : ""}</div>
              )}
            </div>
            {item.phone && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>📞 {item.phone}</div>}
            {item.website && <div style={{ fontSize: "0.85rem", color: "#2563EB" }}>🔗 {item.website}</div>}
          </div>
        )
      case "activity":
      case "meal":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {item.address && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}>📍 {item.address}</div>}
            <div style={twoColGridStyle}>
              {!item.hideDate && item.date && (
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>📅 Date: {item.date} {item.time ? `@ ${item.time}` : ""}</div>
              )}
              {item.duration && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>⏳ Duration: {item.duration}</div>}
            </div>
            {item.phone && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>📞 {item.phone}</div>}
            {item.website && <div style={{ fontSize: "0.85rem", color: "#2563EB" }}>🔗 {item.website}</div>}
          </div>
        )
      case "transport":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8, borderLeft: "2px solid #E5E7EB", paddingLeft: 12 }}>
            <div>
              <div style={{ fontSize: "0.82rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>Departure</div>
              {item.depAddress && <div style={{ fontSize: "0.88rem", color: "#374151" }}>📍 {item.depAddress}</div>}
              {!item.depHideDate && item.depDate && (
                <div style={{ fontSize: "0.82rem", color: "#6B7280" }}>📅 {item.depDate} {item.depTime ? `@ ${item.depTime}` : ""}</div>
              )}
            </div>
            <div>
              <div style={{ fontSize: "0.82rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>Arrival</div>
              {item.arrAddress && <div style={{ fontSize: "0.88rem", color: "#374151" }}>📍 {item.arrAddress}</div>}
              {!item.arrHideDate && item.arrDate && (
                <div style={{ fontSize: "0.82rem", color: "#6B7280" }}>📅 {item.arrDate} {item.arrTime ? `@ ${item.arrTime}` : ""}</div>
              )}
            </div>
          </div>
        )
      case "flight":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            {(item.airline || item.flightNumber) && (
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#111827" }}>
                ✈ {item.airline} {item.flightNumber}
              </div>
            )}
            <div style={twoColGridStyle}>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase" }}>Takeoff</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{item.depAirportCode}</div>
                {item.depAirportName && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.depAirportName}</div>}
                {!item.depHideDate && item.depDate && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.depDate} {item.depTime ? `@ ${item.depTime}` : ""}</div>}
              </div>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase" }}>Landing</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{item.arrAirportCode}</div>
                {item.arrAirportName && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.arrAirportName}</div>}
                {!item.arrHideDate && item.arrDate && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.arrDate} {item.arrTime ? `@ ${item.arrTime}` : ""}</div>}
              </div>
            </div>
          </div>
        )
      case "bookingButton":
        return (
          <div style={{ marginTop: 12 }}>
            <a 
              href={item.buttonUrl || "#"} 
              target="_blank" 
              rel="noreferrer" 
              style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                height: 42, padding: "0 24px", background: "#2563EB", color: "#fff",
                borderRadius: 8, fontWeight: 600, fontSize: "0.9rem", textDecoration: "none"
              }}
            >
              {item.buttonText || "Book Now"}
            </a>
          </div>
        )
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
        const iconEmoji = getIconEmoji(item.icon) || "📢";
        return (
          <div style={{ display: "flex", gap: 12, padding: "16px", background: color, border: `1.5px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontSize: "0.85rem", marginTop: 12 }}>
            <span style={{ fontSize: "1.1rem" }}>{iconEmoji}</span>
            <div style={{ lineHeight: 1.5, fontFamily: "inherit", flex: 1 }}>{item.description || item.highlightText}</div>
          </div>
        );
      }
      default:
        return null
    }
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
          background: "#fff",
          borderBottom: "1px solid #E5E7EB",
          minHeight: 400,
          position: "relative",
          cursor: "pointer",
          outline: isSelected ? "2.5px solid #00A6C4" : "none",
          outlineOffset: "-2.5px"
        }}
        className="itinerary-section"
      >
        {/* Floating vertical control toolbar (Move Up, Move Down, Duplicate, Clear, Delete) */}
        {isSelected && (
          <div 
            style={{
              position: "absolute",
              right: -16,
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 100,
              display: "flex",
              flexDirection: "column",
              background: "#fff",
              border: "1.5px solid #E2E8F0",
              borderRadius: 8,
              padding: "8px 4px",
              gap: 12,
              alignItems: "center",
              boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
              width: 32,
              boxSizing: "border-box"
            }} 
            onClick={e => e.stopPropagation()}
          >
            <button 
              onClick={() => moveSection(idx, -1)} 
              disabled={idx === 0} 
              style={{
                background: "transparent",
                border: "none",
                color: idx === 0 ? "#CBD5E1" : "#475569",
                cursor: idx === 0 ? "not-allowed" : "pointer",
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
              onClick={() => moveSection(idx, 1)} 
              disabled={idx === sections.length - 1} 
              style={{
                background: "transparent",
                border: "none",
                color: idx === sections.length - 1 ? "#CBD5E1" : "#475569",
                cursor: idx === sections.length - 1 ? "not-allowed" : "pointer",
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
              onClick={() => duplicateSection(sec)} 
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
              onClick={() => clearSection(sec.id)} 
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
              onClick={() => deleteSection(sec.id)} 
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

        {/* Left Side (50%) */}
        <div style={{ width: "40%", background: leftBg, padding: 48, display: "flex", flexDirection: "column", justifyContent: "flex-start", borderRight: "1px solid #E5E7EB" }}>
          <div style={{ fontSize: "0.85rem", color: "#F97316", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 8 }}>{sec.subtitle || ""}</div>
          <h2 style={{ fontSize: "2rem", fontWeight: 300, color: "#111827", margin: 0, textTransform: "uppercase", letterSpacing: "0.05em" }}>{sec.title}</h2>
        </div>

        {/* Right Side (50%) */}
        <div style={{ width: "60%", padding: 48, display: "flex", flexDirection: "column", gap: 24 }}>
          {sec.headline && <p style={{ fontSize: "1.1rem", color: "#4B5563", margin: 0, lineHeight: 1.6 }}>{sec.headline}</p>}
          {sec.image && sec.type !== "whatsIncluded" && sec.type !== "map" && (
            <img src={sec.image} style={{ width: "100%", maxHeight: 300, objectFit: "cover", borderRadius: 8 }} />
          )}

          {/* Type Specific Preview Renderers */}
          {sec.type === "overview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, background: "#F9FAFB", padding: 24, borderRadius: 8 }}>
              <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 700, marginBottom: 4 }}>Auto-Generated Navigation Overview</div>
              {sections.filter(s => s.type !== "title" && s.type !== "overview").map((s, i) => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.95rem", fontWeight: 500, color: "#374151" }}>
                  <span style={{ color: "#2563EB" }}>•</span>
                  <span>{s.title}</span>
                </div>
              ))}
            </div>
          )}

          {sec.type === "pricing" && (
            <div style={{ display: "flex", gap: 12, padding: "16px 20px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, color: "#1E40AF", fontSize: "0.88rem" }}>
              <span>⚡</span>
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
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
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ height: 200, background: "#E5E7EB", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280", fontSize: "0.9rem" }}>
                🗺️ [Google Maps integration Placeholder]
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(sec.locations || []).map((loc, i) => (
                  <div key={loc.id} style={{ fontSize: "0.9rem", color: "#374151" }}>
                    {i + 1}. {loc.text}
                  </div>
                ))}
              </div>
            </div>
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
                        style={{
                          position: "absolute",
                          right: -16,
                          top: "50%",
                          transform: "translateY(-50%)",
                          zIndex: 100,
                          display: "flex",
                          flexDirection: "column",
                          background: "#fff",
                          border: "1.5px solid #E2E8F0",
                          borderRadius: 8,
                          padding: "8px 4px",
                          gap: 12,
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
                      <span>{getIconEmoji(item.icon)}</span>
                      <span>{item.title}</span>
                    </div>
                    {renderDescriptionContent(item.description, item.title)}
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

    const updateSection = (updates) => {
      const nextSections = sections.map(s => s.id === editingSection.id ? { ...s, ...updates } : s)
      updateState(nextSections)
    }

    const isWhatsIncluded = editingSection.type === "whatsIncluded"
    const isMap = editingSection.type === "map"

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #F3F4F6", paddingBottom: 14, marginBottom: 4 }}>
          <button onClick={() => setEditingSection(null)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#6B7280" }}>
            <CornerDownLeft size={18} />
          </button>
          <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827" }}>Edit section</h3>
        </div>

        {editingSection.type === "overview" && (
          <div style={{ padding: "12px 16px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, color: "#B45309", fontSize: "0.82rem", lineHeight: 1.5 }}>
            ⚡ The overview list is auto-generated and includes an overview of sections you add to your itinerary. No need to edit manually!
          </div>
        )}

        {editingSection.type === "pricing" && (
          <div style={{ padding: "12px 16px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, color: "#B45309", fontSize: "0.82rem", lineHeight: 1.5 }}>
            ⚡ This section is auto-generated, based on the connected trip. Connect your trip.
          </div>
        )}

        <div>
          <label style={fieldLabelStyle}>Title</label>
          <input 
            value={editingSection.title} 
            onChange={e => updateSection({ title: e.target.value })} 
            style={sidebarInputStyle}
            disabled={editingSection.type === "overview" || editingSection.type === "pricing"}
          />
        </div>

        <div>
          <label style={fieldLabelStyle}>Subtitle</label>
          <input 
            value={editingSection.subtitle || ""} 
            onChange={e => updateSection({ subtitle: e.target.value })} 
            style={sidebarInputStyle}
          />
        </div>

        <div>
          <label style={fieldLabelStyle}>Headline</label>
          <textarea 
            value={editingSection.headline || ""} 
            onChange={e => updateSection({ headline: e.target.value })} 
            style={{ ...sidebarInputStyle, height: 80, resize: "vertical", padding: 10 }}
          />
        </div>

        {!isWhatsIncluded && !isMap && (
          <div>
            <label style={fieldLabelStyle}>Main Image URL</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input 
                value={editingSection.image || ""} 
                onChange={e => updateSection({ image: e.target.value })} 
                style={{ ...sidebarInputStyle, flex: 1, minWidth: 0 }}
                placeholder="/heroes/hero-booking.jpg"
              />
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
                  cursor: "pointer", whiteSpace: "nowrap"
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#E5E7EB"}
                onMouseLeave={e => e.currentTarget.style.background = "#F9FAFB"}
              >
                📁 Upload
              </label>
            </div>
            {uploadingImage && (
              <div style={{ fontSize: "0.75rem", color: "#6B7280", marginTop: 4 }}>Uploading cover image...</div>
            )}
          </div>
        )}

        {isWhatsIncluded && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Inclusions list */}
            <div>
              <label style={fieldLabelStyle}>What's Included List</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(editingSection.inclusions || []).map((inc, i) => (
                  <div key={inc.id} style={{ display: "flex", gap: 8 }}>
                    <input 
                      value={inc.text} 
                      onChange={e => {
                        const nextInclusions = [...editingSection.inclusions]
                        nextInclusions[i].text = e.target.value
                        updateSection({ inclusions: nextInclusions })
                      }} 
                      style={sidebarInputStyle}
                    />
                    <button 
                      onClick={() => {
                        const nextInclusions = editingSection.inclusions.filter((_, idx) => idx !== i)
                        updateSection({ inclusions: nextInclusions })
                      }} 
                      style={{ ...iconBtnStyle, color: "#EF4444" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button 
                  onClick={() => {
                    const newItem = { id: "inc-" + Math.random().toString(36).substring(2, 9), text: "New inclusion item" }
                    updateSection({ inclusions: [...(editingSection.inclusions || []), newItem] })
                  }}
                  style={{ width: "100%", height: 38, border: "1px dashed #E5E7EB", borderRadius: 8, background: "#fff", color: "#2563EB", cursor: "pointer", fontWeight: 600, fontSize: "0.82rem" }}
                >
                  + Add included item
                </button>
              </div>
            </div>

            {/* Exclusions list */}
            <div>
              <label style={fieldLabelStyle}>What's Not Included List</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(editingSection.exclusions || []).map((exc, i) => (
                  <div key={exc.id} style={{ display: "flex", gap: 8 }}>
                    <input 
                      value={exc.text} 
                      onChange={e => {
                        const nextExclusions = [...editingSection.exclusions]
                        nextExclusions[i].text = e.target.value
                        updateSection({ exclusions: nextExclusions })
                      }} 
                      style={sidebarInputStyle}
                    />
                    <button 
                      onClick={() => {
                        const nextExclusions = editingSection.exclusions.filter((_, idx) => idx !== i)
                        updateSection({ exclusions: nextExclusions })
                      }} 
                      style={{ ...iconBtnStyle, color: "#EF4444" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button 
                  onClick={() => {
                    const newItem = { id: "exc-" + Math.random().toString(36).substring(2, 9), text: "New exclusion item" }
                    updateSection({ exclusions: [...(editingSection.exclusions || []), newItem] })
                  }}
                  style={{ width: "100%", height: 38, border: "1px dashed #E5E7EB", borderRadius: 8, background: "#fff", color: "#2563EB", cursor: "pointer", fontWeight: 600, fontSize: "0.82rem" }}
                >
                  + Add not included item
                </button>
              </div>
            </div>
          </div>
        )}

        {isMap && (
          <div>
            <label style={fieldLabelStyle}>Locations</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(editingSection.locations || []).map((loc, i) => (
                <div key={loc.id} style={{ display: "flex", gap: 8 }}>
                  <input 
                    value={loc.text} 
                    onChange={e => {
                      const nextLocs = [...editingSection.locations]
                      nextLocs[i].text = e.target.value
                      updateSection({ locations: nextLocs })
                    }} 
                    style={sidebarInputStyle}
                  />
                  <button 
                    onClick={() => {
                      const nextLocs = editingSection.locations.filter((_, idx) => idx !== i)
                      updateSection({ locations: nextLocs })
                    }} 
                    style={{ ...iconBtnStyle, color: "#EF4444" }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button 
                onClick={() => {
                  const newItem = { id: "loc-" + Math.random().toString(36).substring(2, 9), text: "New Location" }
                  updateSection({ locations: [...(editingSection.locations || []), newItem] })
                }}
                style={{ width: "100%", height: 38, border: "1px dashed #E5E7EB", borderRadius: 8, background: "#fff", color: "#2563EB", cursor: "pointer", fontWeight: 600, fontSize: "0.82rem" }}
              >
                + Add location
              </button>
            </div>
          </div>
        )}

        <button 
          onClick={() => setEditingSection(null)}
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

    const updateItem = (updates) => {
      const nextSections = sections.map(sec => {
        if (sec.id === editingItemSectionId) {
          const nextItems = [...(sec.items || [])]
          nextItems[editingItemIndex] = { ...item, ...updates }
          return { ...sec, items: nextItems }
        }
        return sec
      })
      updateState(nextSections)
    }

    const selectableIcons = getSelectableIconsForType(item.type)

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Header Block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, borderBottom: "1px solid #F1F5F9", paddingBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#1E293B" }}>Edit item</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: "1.1rem", cursor: "pointer", color: "#64748B" }}>•••</span>
              <span style={{ fontSize: "1.1rem", cursor: "pointer", color: "#64748B" }}>⭐</span>
              <button onClick={() => { setEditingItemSectionId(null); setEditingItemIndex(null) }} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B", padding: 0 }}>
                <X size={20} />
              </button>
            </div>
          </div>
          {item.type !== "text" && item.type !== "highlight" && item.type !== "image" && item.type !== "bookingButton" && (
            <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#475569", fontSize: "0.9rem", fontWeight: 500, cursor: "pointer" }}>
              <span>{item.type.charAt(0).toUpperCase() + item.type.slice(1)}</span>
              <span>⋁</span>
            </div>
          )}
        </div>

        {/* Icon selector if applicable */}
        {selectableIcons.length > 0 && (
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
                  {ic.label}
                </button>
              ))}
              <span 
                onClick={() => setIsMoreIconsOpen(prev => !prev)}
                style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748B", cursor: "pointer", marginLeft: 6 }}
              >
                More ⋁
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
                          {ic.label}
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
                    <input value={item.title} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    <input value={item.address || ""} onChange={e => updateItem({ address: e.target.value })} style={sidebarInputStyle} placeholder="🔍 Search Google Maps" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Check in date <span onClick={() => updateItem({ checkInHideDate: !item.checkInHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.checkInHideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.checkInDate || ""} onChange={e => updateItem({ checkInDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Check in time</label>
                      <input type="time" value={item.checkInTime || ""} onChange={e => updateItem({ checkInTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Check out date <span onClick={() => updateItem({ checkOutHideDate: !item.checkOutHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.checkOutHideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.checkOutDate || ""} onChange={e => updateItem({ checkOutDate: e.target.value })} style={sidebarInputStyle} />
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
                    <input value={item.title} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    <input value={item.address || ""} onChange={e => updateItem({ address: e.target.value })} style={sidebarInputStyle} placeholder="🔍 Search Google Maps" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Date <span onClick={() => updateItem({ hideDate: !item.hideDate })} style={hideToggleStyle}>{item.hideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.date || ""} onChange={e => updateItem({ date: e.target.value })} style={sidebarInputStyle} />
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
                    <input value={item.title} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    <input value={item.address || ""} onChange={e => updateItem({ address: e.target.value })} style={sidebarInputStyle} placeholder="🔍 Search Google Maps" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Date <span onClick={() => updateItem({ hideDate: !item.hideDate })} style={hideToggleStyle}>{item.hideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.date || ""} onChange={e => updateItem({ date: e.target.value })} style={sidebarInputStyle} />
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
            case "transport":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Departure address</label>
                    <input value={item.depAddress || ""} onChange={e => updateItem({ depAddress: e.target.value })} style={sidebarInputStyle} placeholder="🔍 Search Google Maps" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Departure date <span onClick={() => updateItem({ depHideDate: !item.depHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.depHideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.depDate || ""} onChange={e => updateItem({ depDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Departure time</label>
                      <input type="time" value={item.depTime || ""} onChange={e => updateItem({ depTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  
                  <div>
                    <label style={fieldLabelStyle}>Destination address</label>
                    <input value={item.arrAddress || ""} onChange={e => updateItem({ arrAddress: e.target.value })} style={sidebarInputStyle} placeholder="🔍 Search Google Maps" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Arrival date <span onClick={() => updateItem({ arrHideDate: !item.arrHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.arrHideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.arrDate || ""} onChange={e => updateItem({ arrDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Arrival time</label>
                      <input type="time" value={item.arrTime || ""} onChange={e => updateItem({ arrTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                </>
              )
            case "flight":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Flight</label>
                    <button 
                      type="button" 
                      style={{ 
                        width: "100%", height: 42, background: "#2C3E50", color: "#fff", 
                        fontWeight: 600, border: "none", borderRadius: 8, cursor: "pointer",
                        fontSize: "0.88rem", display: "flex", alignItems: "center", justifyContent: "center"
                      }}
                    >
                      Search and Add Flight
                    </button>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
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
                    <label style={fieldLabelStyle}>Departure airport code</label>
                    <input value={item.depAirportCode || ""} onChange={e => updateItem({ depAirportCode: e.target.value })} style={sidebarInputStyle} placeholder="e.g. JFK, IST..." />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Departure airport name</label>
                    <input value={item.depAirportName || ""} onChange={e => updateItem({ depAirportName: e.target.value })} style={sidebarInputStyle} placeholder="Enter departure airport name" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Departure date <span onClick={() => updateItem({ depHideDate: !item.depHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.depHideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.depDate || ""} onChange={e => updateItem({ depDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Departure time</label>
                      <input type="time" value={item.depTime || ""} onChange={e => updateItem({ depTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Arrival airport code</label>
                    <input value={item.arrAirportCode || ""} onChange={e => updateItem({ arrAirportCode: e.target.value })} style={sidebarInputStyle} placeholder="e.g. JFK, IST..." />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Arrival airport name</label>
                    <input value={item.arrAirportName || ""} onChange={e => updateItem({ arrAirportName: e.target.value })} style={sidebarInputStyle} placeholder="Enter arrival airport name" />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Arrival date <span onClick={() => updateItem({ arrHideDate: !item.arrHideDate })} style={{ ...hideToggleStyle, color: "#2563EB" }}>{item.arrHideDate ? "👁️ Show" : "👁️ Hide"}</span></label>
                      <input type="date" value={item.arrDate || ""} onChange={e => updateItem({ arrDate: e.target.value })} style={sidebarInputStyle} />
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
            case "bookingButton":
              return (
                <>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <label style={{ ...fieldLabelStyle, marginBottom: 0 }}>Button label</label>
                      <span style={{ fontSize: "0.78rem", color: "#94A3B8" }}>{62 - (item.buttonText || "Book Now").length}</span>
                    </div>
                    <input 
                      value={item.buttonText || "Book Now"} 
                      onChange={e => updateItem({ buttonText: e.target.value.slice(0, 62) })} 
                      style={sidebarInputStyle} 
                    />
                  </div>

                  <div>
                    <label style={{ ...fieldLabelStyle, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>Connect trip</span>
                      <span style={{ fontSize: "0.68rem", color: "#64748B", cursor: "pointer", border: "1px solid #CBD5E1", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }} title="Connect this button to one of your active trips on WeTravel">i</span>
                    </label>
                    <div style={{ border: "1.5px solid #FCA5A5", borderRadius: 8, padding: 16, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, background: "#FEF2F2", textAlign: "center" }}>
                      <span style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: 500 }}>No connected trip</span>
                      <button 
                        type="button" 
                        style={{ 
                          background: "#2D3748", color: "#fff", border: "none", borderRadius: 6, 
                          padding: "8px 16px", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" 
                        }}
                      >
                        Connect Now
                      </button>
                    </div>
                    <div style={{ color: "#EF4444", fontSize: "0.75rem", marginTop: 6, fontWeight: 500 }}>
                      Connect your trip to activate the booking button.
                    </div>
                  </div>

                  <div>
                    <label style={{ ...fieldLabelStyle, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>Highlight color</span>
                      <span style={{ fontSize: "0.68rem", color: "#64748B", cursor: "pointer", border: "1px solid #CBD5E1", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }} title="Customize the background color accent of this button">i</span>
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, ...sidebarInputStyle, padding: "0 10px", background: "#fff", cursor: "pointer" }}>
                      <div style={{ width: 18, height: 18, borderRadius: "50%", background: item.highlightColor || "#334155", border: "1px solid #CBD5E1" }} />
                      <span style={{ fontSize: "0.85rem", color: "#374151" }}>{item.highlightColor || "#334155"}</span>
                    </div>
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
            case "highlight":
              return (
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
              )
            case "text":
            case "information":
            case "image":
              return null
            default:
              return (
                <div>
                  <label style={fieldLabelStyle}>Title</label>
                  <input value={item.title} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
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
                <span style={{ cursor: "pointer" }} title="Bold">B</span>
                <span style={{ cursor: "pointer", fontStyle: "italic" }} title="Italic">I</span>
                <span style={{ cursor: "pointer", textDecoration: "underline" }} title="Underline">U</span>
                <span style={{ cursor: "pointer", textDecoration: "line-through" }} title="Strikethrough">S</span>
                <span style={{ cursor: "pointer" }} title="Bulleted List">☷</span>
                <span style={{ cursor: "pointer" }} title="Numbered List">🔢</span>
                <span style={{ cursor: "pointer" }} title="Insert Link">🔗</span>
                <span style={{ cursor: "pointer" }} title="Emoji">😊</span>
              </div>
              <button style={{ height: 26, padding: "0 10px", background: "#8B5CF6", color: "#fff", border: "none", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}>
                AI ✨
              </button>
            </div>
            <textarea 
              value={item.description || item.highlightText || ""} 
              onChange={e => updateItem({ description: e.target.value, highlightText: e.target.value })} 
              style={{ ...sidebarInputStyle, height: 140, borderTopLeftRadius: 0, borderTopRightRadius: 0, resize: "vertical", padding: 10 }}
              placeholder={item.type === "highlight" ? "Callout highlight message..." : "Enter details..."}
            />
          </div>
        )}

        {/* Image Upload box */}
        {(item.type === "accommodation" || item.type === "transport" || item.type === "flight" || item.type === "image") && (
          <div>
            <label style={fieldLabelStyle}>Image(s)</label>
            <div style={{ border: "1.5px dashed #E2E8F0", borderRadius: 12, padding: "24px 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", background: "#FAFBFD" }}>
              <span style={{ fontSize: "1.5rem", color: "#64748B" }}>+</span>
              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#334155" }}>Add image</span>
            </div>
            <div style={{ textAlign: "center", margin: "10px 0", fontSize: "0.78rem", color: "#64748B" }}>or</div>
            <div style={{ textAlign: "center", fontSize: "0.82rem", color: "#2563EB", cursor: "pointer", fontWeight: 600 }}>🔗 Import from website</div>
          </div>
        )}

        {/* Add Additional Content options grid */}
        <div style={{ marginTop: 12, borderTop: "1px solid #E2E8F0", paddingTop: 16 }}>
          <label style={{ ...fieldLabelStyle, marginBottom: 12 }}>Add additional content</label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            {[
              { label: "Text", icon: "Aa" },
              { label: "Highlight", icon: "📢" },
              { label: "Image", icon: "🖼️" },
              { label: "Video", icon: "▶" },
              { label: "Attachment", icon: "📎" },
              { label: "Link", icon: "🔗" },
              { label: "Map", icon: "🗺️" },
              { label: "Booking Button", icon: "🔘" }
            ].map(sub => (
              <div key={sub.label} style={{ height: 74, border: "1px solid #E2E8F0", borderRadius: 8, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", background: "#fff" }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "#2563EB"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "#E2E8F0"}
              >
                <span style={{ fontSize: "1.2rem" }}>{sub.icon}</span>
                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#475569" }}>{sub.label}</span>
              </div>
            ))}
          </div>
        </div>

        <button 
          onClick={() => { setEditingItemSectionId(null); setEditingItemIndex(null) }}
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
          }
          div[style*="outline"] {
            outline: none !important;
          }
          .itinerary-section {
            border: none !important;
            box-shadow: none !important;
            margin-bottom: 0 !important;
            page-break-inside: avoid;
            page-break-after: auto;
          }
        }
      `}</style>
      {/* Top bar */}
      <div className="no-print" style={{ height: 64, background: "#1F2937", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", color: "#fff", borderBottom: "1px solid #374151", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit", fontSize: "0.9rem" }}>
            <ChevronLeft size={20} /> Back
          </button>
          <div style={{ width: 1, height: 24, background: "#4B5563" }} />
          <input 
            value={title} 
            onChange={e => updateState(sections, e.target.value)} 
            style={{ background: "transparent", border: "none", color: "#fff", fontSize: "1.1rem", fontWeight: 600, outline: "none", width: 240 }}
          />
          <button onClick={undo} disabled={historyIndex <= 0} style={{ opacity: historyIndex <= 0 ? 0.4 : 1, background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><Undo size={18} /></button>
          <button onClick={redo} disabled={historyIndex >= history.length - 1} style={{ opacity: historyIndex >= history.length - 1 ? 0.4 : 1, background: "transparent", border: "none", color: "#fff", cursor: "pointer" }}><Redo size={18} /></button>
          <span style={{ fontSize: "0.78rem", color: "#9CA3AF", marginLeft: 8 }}>{saveStatus === "Saved" ? "☁️ Saved" : saveStatus}</span>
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
          <button style={{ background: "transparent", border: "none", color: "#9CA3AF", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 4 }}><Settings size={16} /> Settings</button>
          <button style={{ background: "transparent", border: "none", color: "#9CA3AF", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 4 }}><Share2 size={16} /> Share</button>
        </div>
      </div>

      {/* Horizontal Navigation Bar */}
      <div className="no-print" style={{ height: 50, background: "#fff", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", flexShrink: 0, fontFamily: "inherit" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: 24, overflowX: "auto", whiteSpace: "nowrap", height: "100%", alignItems: "center" }}>
          {sections.map(sec => (
            <a 
              key={sec.id} 
              href={`#${sec.id}`}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth" })
              }}
              style={{
                fontSize: "0.78rem",
                fontWeight: 700,
                color: "#4B5563",
                textDecoration: "none",
                textTransform: "uppercase",
                height: "100%",
                display: "flex",
                alignItems: "center",
                borderBottom: "2px solid transparent",
                transition: "all 0.15s"
              }}
              onMouseEnter={e => e.currentTarget.style.color = "#111827"}
              onMouseLeave={e => e.currentTarget.style.color = "#4B5563"}
            >
              {sec.title}
            </a>
          ))}
        </div>
        
        {/* Right Action Icons & Book Now CTA */}
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span style={{ fontSize: "1.1rem", cursor: "pointer", color: "#4B5563" }} title="Mobile View">📱</span>
          <span style={{ fontSize: "1.1rem", cursor: "pointer", color: "#4B5563" }} title="Feedback">💬</span>
          <span 
            onClick={() => window.print()} 
            style={{ fontSize: "1.1rem", cursor: "pointer", color: "#4B5563" }} 
            title="Export PDF"
          >
            📄
          </span>
          <button style={{ height: 32, padding: "0 16px", background: "#BFDBFE", border: "none", color: "#1E3A8A", borderRadius: 6, fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", fontFamily: "inherit" }}>
            Book Now
          </button>
        </div>
      </div>

      {/* Editor Canvas workspace */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        
        {/* Content Workspace (Center) */}
        <div id="itinerary-print-area" style={{ flex: 1, overflowY: "auto", background: "#F3F4F6" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {sections.map((sec, idx) => (
              <React.Fragment key={sec.id}>
                {renderSectionVisual(sec, idx)}
                
                {/* Centered Add Section Divider */}
                <div className="no-print" style={{ height: 48, position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ position: "absolute", left: 40, right: 40, height: 1, background: "#E5E7EB", zIndex: 1 }} />
                  <button 
                    onClick={() => {
                      setIsAddSectionModalOpen(true)
                      // Remember context: insert section after current index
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
            ))}
          </div>
        </div>

        {/* Sidebar Editors (Right side) */}
        {(editingSection || (editingItemSectionId !== null && editingItemIndex !== null)) && (
          <div className="no-print" style={{ width: 420, borderLeft: "1px solid #E5E7EB", background: "#fff", display: "flex", flexDirection: "column", overflowY: "auto", padding: 24, flexShrink: 0 }}>
            {editingSection ? renderSectionEditorContent() : renderItemEditorContent()}
          </div>
        )}

      </div>

      {/* Add Section Modal Overlay */}
      {isAddSectionModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 12, width: 500, overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", borderBottom: "1px solid #F3F4F6" }}>
              <span style={{ fontWeight: 700, color: "#111827", fontSize: "1.05rem" }}>Add section</span>
              <button onClick={() => setIsAddSectionModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <input style={sidebarInputStyle} placeholder="🔍 Search library sections" />
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 8 }}>
                {/* Content section card */}
                <div 
                  onClick={() => addSection("content")}
                  style={{ padding: 20, border: "1.5px solid #E5E7EB", borderRadius: 12, cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F0FDFA" }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.background = "#fff" }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: 12 }}>📄</div>
                  <h4 style={{ margin: "0 0 6px", color: "#111827", fontWeight: 700 }}>Content</h4>
                  <p style={{ margin: 0, fontSize: "0.78rem", color: "#6B7280", lineHeight: 1.5 }}>
                    Add activities, accommodations, images, descriptions and even videos.
                  </p>
                </div>

                {/* Map section card */}
                <div 
                  onClick={() => addSection("map")}
                  style={{ padding: 20, border: "1.5px solid #E5E7EB", borderRadius: 12, cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB"; e.currentTarget.style.background = "#F0FDFA" }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB"; e.currentTarget.style.background = "#fff" }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: 12 }}>🗺️</div>
                  <h4 style={{ margin: "0 0 6px", color: "#111827", fontWeight: 700 }}>Map</h4>
                  <p style={{ margin: 0, fontSize: "0.78rem", color: "#6B7280", lineHeight: 1.5 }}>
                    Add locations to give your participant a view of the amazing places they will be exploring.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Item Modal Overlay */}
      {isAddItemModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 12, width: 720, overflow: "hidden", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px 10px", borderBottom: "none" }}>
              <span style={{ fontWeight: 600, color: "#1E293B", fontSize: "1.1rem" }}>Add item</span>
              <button onClick={() => setIsAddItemModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B" }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: "0 24px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Search Bar */}
              <div style={{ position: "relative", marginBottom: 8 }}>
                <Search size={18} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#64748B" }} />
                <input 
                  placeholder="Search library items" 
                  style={{
                    width: "100%", height: 42, paddingLeft: 42, paddingRight: 14,
                    border: "1px solid #E2E8F0", borderRadius: 8, fontFamily: "inherit",
                    fontSize: "0.9rem", outline: "none", boxSizing: "border-box", color: "#1E293B"
                  }}
                />
              </div>

              {/* Grid categories */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }}>
                {ROW1_TYPES.map(rt => {
                  const Icon = rt.icon
                  return (
                    <button 
                      key={rt.type} 
                      onClick={() => handleSelectItemType(rt.type)}
                      style={{
                        height: 90, border: "none", borderRadius: 8, background: "transparent",
                        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                        gap: 10, cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s"
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = "#F1F5F9"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    >
                      <Icon size={24} strokeWidth={1.5} style={{ color: "#475569" }} />
                      <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "#334155" }}>{rt.label}</span>
                    </button>
                  )
                })}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 12 }}>
                {ROW2_TYPES.map(rt => {
                  const Icon = rt.icon
                  return (
                    <button 
                      key={rt.type} 
                      onClick={() => handleSelectItemType(rt.type)}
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
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
