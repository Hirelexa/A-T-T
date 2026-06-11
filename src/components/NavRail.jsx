import React, { useState, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"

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
        // sub: [
        //   { label: "Passport Artchitectours", path: "/passport", sub: [] },
        // ],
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
              { label: "New York Architecture", path: "/coming-soon", sub: [] },
              { label: "Brazil: Oscar Niemeyer", path: "/coming-soon", sub: [] },
              { label: "Chicago Architecture", path: "/coming-soon", sub: [] },
              { label: "Chile: Landscape Architecture", path: "/coming-soon", sub: [] },
              { label: "Architecture of Peru", path: "/coming-soon", sub: [] },
              { label: "Mexico: Luis Barragan", path: "/coming-soon", sub: [] },
            ],
          },
          {
            label: "Asia & Oceania",
            path: "/destinations/asia-oceania",
            sub: [
              { label: "Indian Architecture", path: "/coming-soon", sub: [] },
              { label: "Japanese Architecture", path: "/coming-soon", sub: [] },
              { label: "China: Beijing & Shanghai", path: "/coming-soon", sub: [] },
            ],
          },
          {
            label: "Africa & Middle East",
            path: "/destinations/africa-middle-east",
            sub: [
              { label: "Dubai & Abu Dhabi Architecture", path: "/coming-soon", sub: [] },
            ],
          },
        ],
      },
      {
        label: "ARCHITECTURE TRAVEL SERVICES",
        path: "/coming-soon",
        sub: [
          { label: "Student Trips for Groups", path: "/services/student-trips", sub: [] },
          { label: "Trips for Professionals", path: "/services/professionals", sub: [] },
          { label: "Tailor Made", path: "/services/tailor-made", sub: [] },
        ],
      },
    ],
  },
  {
    label: "TRAVEL SERVICES",
    path: "/travel-services",
    sub: [
      { label: "Student Trips for Groups", path: "/coming-soon", sub: [] },
      { label: "Trips for Professionals", path: "/coming-soon", sub: [] },
      { label: "Tailor Made", path: "/coming-soon", sub: [] },
    ],
  },
  {
    label: "ABOUT US",
    path: "/about",
    sub: [
      { label: "Our Mission", path: "/about", sub: [] },
      { label: "Reviews", path: "/coming-soon", sub: [] },
      { label: "CRS", path: "/coming-soon", sub: [] },
    ],
  },
  {
    label: "CONTACT",
    path: "/contact",
    sub: [
      { label: "Get in Touch", path: "/contact", sub: [] },
      { label: "Social Media", path: "/coming-soon", sub: [] },
      { label: "Artchitectours Passport", path: "/coming-soon", sub: [] },
      { label: "Subscribe Newsletter", path: "/coming-soon", sub: [] },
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

function SubPanel({ items = [], selectedLabel, onSelect, onHover }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px" }}>
      {items.map((item) => (
        <button
          key={item.label}
          className="pill-btn"
          onMouseEnter={() => onHover && onHover(item)}
          onClick={(e) => { e.stopPropagation(); onSelect(item) }}
          style={{
            fontSize: "0.62rem",
            padding: "8px 16px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            whiteSpace: "nowrap",
            lineHeight: "1.3",
            boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
            borderRadius: "10px",
            background: selectedLabel === item.label ? "#c0392b" : "#E8554A",
          }}
        >
          {item.label}
          {item.sub?.length > 0 && <span style={{ fontSize: "0.85em", opacity: 0.85 }}>›</span>}
        </button>
      ))}
    </div>
  )
}

export function NavRail({ activeTab, onTabChange, tripDetailNav = false, onSignUpClick = null }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [openTab, setOpenTab] = useState(null)
  const [openPath, setOpenPath] = useState([])

  useEffect(() => {
    setOpenTab(null)
    setOpenPath([])
  }, [location.pathname])

  const handleTabHover = (tabObj) => {
    if (tabObj.sub?.length) {
      setOpenTab(tabObj.label)
      setOpenPath([])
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
    for (let i = 0; i < openPath.length; i++) {
      const children = getChildrenAtPath(activeTabData.sub, openPath.slice(0, i + 1))
      if (children.length > 0) panels.push({ items: children, level: i + 1 })
    }
  }

  return (
    <div
      style={{ display: "flex", flexDirection: "row", flexShrink: 0, alignItems: "stretch" }}
      onMouseLeave={() => { setOpenTab(null); setOpenPath([]) }}
    >
      {MAIN_TABS.map((tab) => {
        const isActive = activeTab === tab.label
        const isOpen = openTab === tab.label
        return (
          <div
            key={tab.label}
            style={{ position: "relative", display: "flex", flexDirection: "column", alignSelf: "stretch" }}
            onMouseEnter={() => handleTabHover(tab)}
          >
            <div className="nav-col" onClick={() => handleTabClick(tab)}>
              <div className="nav-capsule" style={{ background: isActive ? "#FC6A56" : "#E8EDF5" }}>
                <span className="dot" style={{ background: isActive ? "#fff" : "#2346C8" }} />
                <span className="vert-text" style={{ fontSize: "1.1rem", color: "#2346C8" }}>
                  {tab.label}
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
