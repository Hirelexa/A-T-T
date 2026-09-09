import React, { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useLanguage } from "../i18n"

const MAIN_TABS = [
  {
    label: "SIGN UP",
    path: "/signup",
    sub: [],
  },
  {
    label: "TRIPS",
    path: "/trips",
    sub: [
      {
        label: "NEXT DEPARTURES",
        path: "/passport",
      },
      {
        label: "DESTINATIONS",
        path: "/trips",
        sub: [
          {
            label: "European Architecture",
            path: "/destinations/european",
            sub: [
              { label: "Finland: Alvar Aalto", path: "/destinations/finland-alvar-aalto", sub: [] },
              { label: "Dutch Architecture", path: "/destinations/dutch-architecture", sub: [] },
              { label: "French Architecture", path: "/destinations/french-architecture", sub: [] },
              { label: "London at the Olympics", path: "/destinations/london-olympics", sub: [] },
              { label: "Basel Architecture", path: "/destinations/basel-architecture", sub: [] },
              { label: "Danish / Swedish Architecture", path: "/destinations/danish-swedish-architecture", sub: [] },
              { label: "Le Corbusier: France & Switzerland", path: "/destinations/france-switzerland-le-corbusier", sub: [] },
              { label: "Switzerland: Peter Zumthor", path: "/destinations/switzerland-peter-zumthor", sub: [] },
              { label: "German Architecture: The Bauhaus", path: "/destinations/german-bauhaus", sub: [] },
              { label: "Glasgow & Edinburgh: Mackintosh", path: "/destinations/glasgow-edinburgh", sub: [] },
            ],
          },
          {
            label: "Mediterranean-European",
            path: "/destinations/mediterranean",
            sub: [
              { label: "Spanish Architecture",          path: "/destinations/spanish-architecture",    sub: [] },
              { label: "Cultural Activities in Spain",  path: "/destinations/cultural-activities-spain", sub: [] },
              { label: "Portugal: Alvaro Siza",         path: "/destinations/portugal-alvaro-siza",    sub: [] },
              { label: "Italian Architecture",          path: "/destinations/italian-architecture",    sub: [] },
              { label: "Greek Architecture",            path: "/destinations/greek-architecture",      sub: [] },
            ],
          },
          {
            label: "America",
            path: "/destinations/america",
            sub: [
              { label: "New York Architecture", path: "/destinations/new-york-architecture", sub: [] },
              { label: "Brazil: Oscar Niemeyer", path: "/destinations/brazil-oscar-niemeyer", sub: [] },
              { label: "Chicago Architecture", path: "/destinations/chicago-architecture", sub: [] },
              { label: "Chile: Landscape Architecture", path: "/destinations/chile-landscape-architecture", sub: [] },
              { label: "Architecture of Peru", path: "/destinations/architecture-of-peru", sub: [] },
              { label: "Mexico: Luis Barragan", path: "/destinations/mexican-architecture-luis-barragan", sub: [] },
            ],
          },
          {
            label: "Asia & Oceania",
            path: "/destinations/asia-oceania",
            sub: [
              { label: "Indian Architecture", path: "/destinations/indian-architecture", sub: [] },
              { label: "Japanese Architecture", path: "/destinations/japanese-architecture", sub: [] },
              { label: "China: Beijing & Shanghai", path: "/destinations/china-beijing-shanghai", sub: [] },
            ],
          },
          {
            label: "Africa & Middle East",
            path: "/destinations/africa-middle-east",
            sub: [
              { label: "Dubai & Abu Dhabi Architecture", path: "/destinations/dubai-abu-dhabi", sub: [] },
            ],
          },
        ],
      },
      {
        label: "CREATE YOUR TRIP",
        path: "/coming-soon",
      },
    ],
  },
  {
    label: "TRAVEL SERVICES",
    path: "/travel-services",
    sub: [
      { label: "Student Trips for Groups", path: "/services/student-trips", sub: [] },
      { label: "Trips for Professionals", path: "/services/professionals", sub: [] },
      { label: "Tailor Made", path: "/services/tailor-made", sub: [] },
    ],
  },
  {
    label: "CSR",
    path: "/csr/unicef-pymes-amigas",
    sub: [
      { label: "UNICEF – Pymes Amigas", path: "/csr/unicef-pymes-amigas", sub: [] },
      { label: "CO2 Footprint", path: "/csr/co2-footprint", sub: [] },
    ],
  },
  {
    label: "CONTACT",
    path: "/contact",
    sub: [
      { label: "Company", path: "/contact/company", sub: [] },
      { label: "Clients", path: "/contact/clients", sub: [] },
      { label: "Booking conditions", path: "/contact/booking-conditions", sub: [] },
      { label: "Subscribe to our Newsletter", path: "/contact/newsletter", sub: [] },
    ],
  },
]

function getChildrenAtPath(items, path) {
  if (!path.length) return []
  const item = items.find(i => i.label === path[0])
  if (!item) return []
  if (path.length === 1) return item.sub || []
  return getChildrenAtPath(item.sub || [], path.slice(1))
}

function SubPanel({ items = [], selectedLabel, onSelect, onHover, maxHeight = 350, hideChevron = false }) {
  const { t } = useLanguage()
  const translateLabel = (lbl) => {
    if (!lbl) return ""
    const key = "nav." + lbl.toLowerCase()
      .replace(/ – /g, "_")
      .replace(/ - /g, "_")
      .replace(/ & /g, "_")
      .replace(/ /g, "_")
    return t(key, lbl)
  }

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-end",
      gap: "8px",
      maxHeight: `${maxHeight}px`,
      overflowY: "auto",
      overflowX: "visible",
      paddingBottom: "4px",
      scrollbarWidth: "thin",
    }}>
      {items.map((item) => (
        <button
          key={item.label}
          className="pill-btn"
          onMouseEnter={() => onHover && onHover(item)}
          onClick={(e) => { e.stopPropagation(); onSelect(item) }}
          style={{
            fontSize: "0.75rem",
            padding: "8px 16px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            lineHeight: "1.3",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
            borderRadius: "10px",
            background: selectedLabel === item.label ? "#1D4ED8" : "#2563EB",
            maxWidth: "210px",
            minWidth: 0,
            flexShrink: 0,
          }}
        >
          <span style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
            minWidth: 0,
          }}>
            {translateLabel(item.label)}
          </span>
          {item.sub?.length > 0 && !hideChevron && (
            <span style={{ fontSize: "0.85em", opacity: 0.85, flexShrink: 0 }}>›</span>
          )}
        </button>
      ))}
    </div>
  )
}

export function NavRail({ activeTab, onTabChange, tripDetailNav = false, onSignUpClick = null, maxSubDepth = 1 }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useLanguage()
  const translateLabel = (lbl) => {
    if (!lbl) return ""
    const key = "nav." + lbl.toLowerCase()
      .replace(/ – /g, "_")
      .replace(/ - /g, "_")
      .replace(/ & /g, "_")
      .replace(/ /g, "_")
    return t(key, lbl)
  }

  const [openTab, setOpenTab] = useState(null)
  const [openPath, setOpenPath] = useState([])
  const [panelMaxHeight, setPanelMaxHeight] = useState(350)
  const navRef = useRef(null)

  useEffect(() => {
    setOpenTab(null)
    setOpenPath([])
  }, [location.pathname])

  const recalcPanelHeight = useCallback(() => {
    if (!navRef.current) return
    const rect = navRef.current.getBoundingClientRect()
    const available = window.innerHeight - rect.top - 60 - 80
    setPanelMaxHeight(Math.max(available, 120))
  }, [])

  useEffect(() => {
    window.addEventListener("resize", recalcPanelHeight)
    return () => window.removeEventListener("resize", recalcPanelHeight)
  }, [recalcPanelHeight])

  const handleTabHover = (tabObj) => {
    if (maxSubDepth === 0) return
    if (tabObj.sub?.length) {
      setOpenTab(tabObj.label)
      setOpenPath([])
      recalcPanelHeight()
    } else {
      setOpenTab(null)
      setOpenPath([])
    }
  }

  const handleTabClick = (tabObj) => {
    const { label, path } = tabObj
    if (label === "SIGN UP" && onSignUpClick) { onSignUpClick(); return }
    onTabChange && onTabChange(label)
    navigate(path)
  }

  const handleSubHover = (item, level) => {
    if (level >= maxSubDepth - 1) return
    if (item.sub?.length > 0) {
      setOpenPath(prev => [...prev.slice(0, level), item.label])
    } else {
      setOpenPath(prev => prev.slice(0, level))
    }
  }

  const handleSubSelect = (item) => {
    navigate(item.path)
  }

  const activeTabData = MAIN_TABS.find(t => t.label === openTab)

  const panels = []
  if (activeTabData && activeTabData.sub.length > 0) {
    panels.push({ items: activeTabData.sub, level: 0 })
    for (let i = 0; i < openPath.length && i < maxSubDepth - 1; i++) {
      const children = getChildrenAtPath(activeTabData.sub, openPath.slice(0, i + 1))
      if (children.length > 0) panels.push({ items: children, level: i + 1 })
    }
  }

  return (
    <div
      ref={navRef}
      style={{ display: "flex", flexDirection: "row", width: "100%", alignItems: "stretch" }}
      onMouseLeave={() => { setOpenTab(null); setOpenPath([]) }}
    >
      {MAIN_TABS.map((tab) => {
        const isActive = activeTab === tab.label
        const isOpen = openTab === tab.label
        return (
          <div
            key={tab.label}
            style={{ position: "relative", display: "flex", flexDirection: "column", alignSelf: "stretch", flex: 1 }}
            onMouseEnter={() => handleTabHover(tab)}
          >
            <div className="nav-col" onClick={() => handleTabClick(tab)}>
              <div className="nav-capsule" style={{ background: isActive ? "#2563EB" : "#EEF1F6" }}>
                <span className="dot" style={{ background: isActive ? "#fff" : "#0F172A" }} />
                <span className="vert-text" style={{ fontSize: "1.1rem", color: isActive ? "#fff" : "#0F172A" }}>
                  {translateLabel(tab.label)}
                </span>
              </div>

              {isOpen && panels.length > 0 && (
                <div
                  style={{
                    position: "absolute",
                    top: "260px",
                    right: "100%",
                    display: "flex",
                    flexDirection: "row-reverse",
                    alignItems: "flex-start",
                    gap: "6px",
                    paddingRight: "10px",
                    zIndex: 200,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {panels.map(({ items, level }) => (
                    <SubPanel
                      key={level}
                      items={items}
                      selectedLabel={openPath[level]}
                      onSelect={(item) => handleSubSelect(item)}
                      onHover={(item) => handleSubHover(item, level)}
                      maxHeight={panelMaxHeight}
                      hideChevron={level >= maxSubDepth - 1}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
