import React, { useState, useEffect, useCallback } from "react"
import { cmsPagesApi } from "../lib/api"
import { RotateCcw, X } from "lucide-react"

const C = {
  primary: "#2563EB",
  primaryHover: "#1D4ED8",
  coral: "#FF6B5A",
  coralHover: "#E05342",
  dark: "#111827",
  mid: "#374151",
  muted: "#6B7280",
  subtle: "#9CA3AF",
  border: "#E5E7EB",
  bg: "#F9FAFB",
  white: "#FFFFFF",
  green: "#22C55E",
  greenBg: "#DCFCE7",
  greenText: "#166534",
  red: "#EF4444",
  redBg: "#FEE2E2",
  redText: "#991B1B",
}

const s = {
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "24px", marginBottom: 20 },
  pageTitle: { fontSize: "1.35rem", fontWeight: 700, color: C.dark, margin: "0 0 4px", fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem", color: C.muted, margin: "0 0 24px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 38, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  btnPrimary: { height: 38, padding: "0 18px", border: "none", borderRadius: 6, background: C.coral, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6 },
  btnGhost: { height: 36, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 },
  btnDanger: { height: 34, padding: "0 12px", border: `1px solid #FCA5A5`, borderRadius: 6, background: "#FEF2F2", color: C.redText, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 },
  btnIcon: { width: 32, height: 32, border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.mid },
}

const DEFAULT_TRIP_MENU = [
  {
    title: "TRIPS ·",
    link_url: "/trips",
    sub: [
      { label: "Next Departures", to: "/trips/next-departures" },
      { label: "Destinations", to: "/destinations" },
      { label: "Make Your Own Trip", to: "/make-your-own-trip" },
    ],
  },
  {
    title: "CLUB ·",
    link_url: "/club",
    sub: [
      { label: "Architecture Trips CLUB", to: "/club" },
      { label: "Member Privileges", to: "/club", hash: "privileges" },
    ],
  },
  {
    title: "TRAVEL SERVICES ·",
    link_url: "/services",
    sub: [
      { label: "Group Trips", to: "/services", search: { service: "group-trips" } },
      { label: "Custom Itineraries", to: "/services", search: { service: "custom-itineraries" } },
      { label: "Corporate Journeys", to: "/services", search: { service: "corporate" } },
    ],
  },
  {
    title: "ABOUT US ·",
    link_url: "/about",
    sub: [
      { label: "Booking Conditions", to: "/about", hash: "conditions" },
      { label: "CSR", to: "/about", hash: "csr" },
    ],
  },
  {
    title: "CONTACT ·",
    link_url: "/contact",
    sub: [
      { label: "Subscribe Newsletter", to: "/contact", hash: "newsletter" },
    ],
  },
]

export default function TripMenuContent({ module = "trips" }) {
  const [selectedLang, setSelectedLang] = useState("ENG")
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [savingItemId, setSavingItemId] = useState(null)
  const [addingItem, setAddingItem] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (message, ok = true) => {
    setToast({ message, ok })
    setTimeout(() => setToast(null), 3500)
  }

  const loadMenu = useCallback(() => {
    setLoading(true)
    cmsPagesApi.getPage("global-header", selectedLang)
      .then(page => {
        const menuSec = (page.sections || []).find(s => s.section_key === "main_menu")
        const rawItems = (menuSec?.items || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        const parsed = rawItems.map(item => {
          let subList = []
          try {
            if (item.body) {
              const b = JSON.parse(item.body)
              if (Array.isArray(b)) subList = b
            }
          } catch {
            subList = []
          }
          return {
            id: item.id,
            title: item.title || "",
            link_url: item.link_url || "",
            sort_order: item.sort_order ?? 0,
            sub: subList,
          }
        })
        setItems(parsed)
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [selectedLang])

  useEffect(() => {
    loadMenu()
  }, [loadMenu])

  const handleUpdateItemField = (id, field, value) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, [field]: value } : it))
  }

  const handleUpdateSubItem = (itemId, subIndex, subField, val) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      const nextSub = [...it.sub]
      nextSub[subIndex] = { ...nextSub[subIndex], [subField]: val }
      return { ...it, sub: nextSub }
    }))
  }

  const handleAddSubItem = (itemId) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      const nextSub = [...(it.sub || []), { label: "New Sub Item", to: "/pages/custom" }]
      return { ...it, sub: nextSub }
    }))
  }

  const handleDeleteSubItem = (itemId, subIndex) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      const nextSub = it.sub.filter((_, idx) => idx !== subIndex)
      return { ...it, sub: nextSub }
    }))
  }

  const handleMoveSubItem = (itemId, subIndex, direction) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      const targetIndex = subIndex + direction
      if (targetIndex < 0 || targetIndex >= it.sub.length) return it
      const nextSub = [...it.sub]
      const [moved] = nextSub.splice(subIndex, 1)
      nextSub.splice(targetIndex, 0, moved)
      return { ...it, sub: nextSub }
    }))
  }

  const handleSaveItem = (item) => {
    setSavingItemId(item.id)
    const payload = {
      title: item.title,
      link_url: item.link_url,
      sort_order: item.sort_order,
      body: JSON.stringify(item.sub || []),
    }
    cmsPagesApi.updateItem("global-header", "main_menu", item.id, payload, selectedLang)
      .then(() => showToast(`Menu item "${item.title || "Untitled"}" saved successfully`))
      .catch(e => showToast(e.message || "Failed to save item", false))
      .finally(() => setSavingItemId(null))
  }

  const handleDeleteItem = (itemId, itemTitle) => {
    if (!window.confirm(`Delete menu item "${itemTitle || "Untitled"}"? This will remove it from website navigation.`)) return
    cmsPagesApi.deleteItem("global-header", "main_menu", itemId)
      .then(() => {
        showToast("Menu item deleted")
        loadMenu()
      })
      .catch(e => showToast(e.message || "Failed to delete item", false))
  }

  const handleMoveItem = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= items.length) return
    const a = items[index]
    const b = items[targetIndex]
    
    // Swap sort orders
    const aOrder = b.sort_order !== undefined ? b.sort_order : targetIndex
    const bOrder = a.sort_order !== undefined ? a.sort_order : index

    Promise.all([
      cmsPagesApi.updateItem("global-header", "main_menu", a.id, { sort_order: aOrder }, selectedLang),
      cmsPagesApi.updateItem("global-header", "main_menu", b.id, { sort_order: bOrder }, selectedLang),
    ])
      .then(() => {
        showToast("Menu order updated")
        loadMenu()
      })
      .catch(e => showToast(e.message || "Failed to reorder", false))
  }

  const handleAddItem = () => {
    setAddingItem(true)
    const nextOrder = items.length > 0 ? Math.max(...items.map(it => it.sort_order ?? 0)) + 10 : 10
    const newItem = {
      title: "NEW MENU ITEM ·",
      link_url: "/pages/custom-page",
      sort_order: nextOrder,
      body: JSON.stringify([]),
    }
    cmsPagesApi.createItem("global-header", "main_menu", newItem, selectedLang)
      .then(() => {
        showToast("New menu item created")
        loadMenu()
      })
      .catch(e => showToast(e.message || "Failed to add item", false))
      .finally(() => setAddingItem(false))
  }

  const handleResetToDefault = () => {
    if (!window.confirm("Initialize or reset menu to default Trip website structure (TRIPS, CLUB, SERVICES, ABOUT US, CONTACT)? Existing items in main_menu will be replaced.")) return
    setLoading(true)
    // Delete existing items
    const deletePromises = items.map(it => cmsPagesApi.deleteItem("global-header", "main_menu", it.id))
    Promise.all(deletePromises)
      .then(() => {
        // Create default items sequentially
        let promiseChain = Promise.resolve()
        DEFAULT_TRIP_MENU.forEach((def, idx) => {
          promiseChain = promiseChain.then(() =>
            cmsPagesApi.createItem("global-header", "main_menu", {
              title: def.title,
              link_url: def.link_url,
              sort_order: (idx + 1) * 10,
              body: JSON.stringify(def.sub || []),
            }, "ENG")
          )
        })
        return promiseChain
      })
      .then(() => {
        showToast("Menu initialized to default structure")
        loadMenu()
      })
      .catch(e => showToast(e.message || "Reset failed", false))
      .finally(() => setLoading(false))
  }

  return (
    <div style={{ maxWidth: 940 }}>
      {toast && (
        <div style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          zIndex: 9999,
          background: toast.ok ? C.green : C.red,
          color: "#fff",
          padding: "12px 20px",
          borderRadius: 8,
          fontWeight: 600,
          fontSize: "0.85rem",
          boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <h1 style={s.pageTitle}>Trips Website Menu Management</h1>
          <p style={s.pageSubtitle}>
            Manage, reorder, add, and remove top-level navigation items and dropdown sub-items across English, Spanish, and French.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={handleResetToDefault}
            style={s.btnGhost}
            title="Replaces current menu with standard Trips structure"
          >
            <RotateCcw size={13} style={{ verticalAlign: "-2px", marginRight: 6 }} />Restore Default Menu
          </button>
          <button
            type="button"
            onClick={handleAddItem}
            disabled={addingItem}
            style={s.btnPrimary}
          >
            + Add Menu Item
          </button>
        </div>
      </div>

      {/* Editing Language Bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, background: "#f5f5f7", padding: "12px 18px", borderRadius: 8, border: "1px solid #e5e5ea" }}>
        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
        <div style={{ display: "flex", gap: 6 }}>
          {[
            { code: "ENG", label: "English" },
            { code: "ESP", label: "Spanish" },
            { code: "FRA", label: "French" },
          ].map(lang => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setSelectedLang(lang.code)}
              style={{
                padding: "6px 14px",
                fontSize: "0.75rem",
                fontWeight: 700,
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                transition: "background 0.2s, color 0.2s",
                background: selectedLang === lang.code ? C.coral : "#e5e5ea",
                color: selectedLang === lang.code ? "#ffffff" : "#48484a",
              }}
            >
              {lang.label}
            </button>
          ))}
        </div>
        <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: C.muted }}>
          Editing labels for {selectedLang === "ENG" ? "English" : selectedLang === "ESP" ? "Spanish" : "French"} visitors
        </span>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: "center", color: C.muted, background: C.white, borderRadius: 8, border: `1px solid ${C.border}` }}>
          Loading menu structure…
        </div>
      ) : items.length === 0 ? (
        <div style={{ ...s.card, textAlign: "center", padding: "48px 24px" }}>
          <div style={{ fontSize: "1.1rem", fontWeight: 700, color: C.dark, marginBottom: 8 }}>
            No Custom Menu Items Found
          </div>
          <p style={{ fontSize: "0.85rem", color: C.muted, maxWidth: 480, margin: "0 auto 20px" }}>
            The Trips website is currently displaying the built-in system navigation (TRIPS, CLUB, TRAVEL SERVICES, ABOUT US, CONTACT).
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
            <button type="button" onClick={handleResetToDefault} style={s.btnPrimary}>
              Initialize Custom Menu with Defaults
            </button>
            <button type="button" onClick={handleAddItem} style={s.btnGhost}>
              + Create Empty Item
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {items.map((item, index) => {
            const isSaving = savingItemId === item.id
            return (
              <div key={item.id} style={{ ...s.card, marginBottom: 0, border: `1px solid ${C.border}`, position: "relative" }}>
                {/* Header bar of menu item */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "#f0f0f5", padding: "3px 8px", borderRadius: 4, color: C.mid }}>
                      #{index + 1}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: "0.95rem", color: C.dark }}>
                      {item.title || "Untitled Menu Item"}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: C.muted, fontFamily: "monospace" }}>
                      {item.link_url || "(no URL)"}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveItem(index, -1)}
                      style={{ ...s.btnIcon, opacity: index === 0 ? 0.35 : 1, cursor: index === 0 ? "not-allowed" : "pointer" }}
                      title="Move Up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      onClick={() => handleMoveItem(index, 1)}
                      style={{ ...s.btnIcon, opacity: index === items.length - 1 ? 0.35 : 1, cursor: index === items.length - 1 ? "not-allowed" : "pointer" }}
                      title="Move Down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id, item.title)}
                      style={s.btnDanger}
                      title="Delete menu item"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Top-level fields */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                  <div>
                    <label style={s.label}>
                      Menu Item Label ({selectedLang})
                    </label>
                    <input
                      type="text"
                      style={s.input}
                      value={item.title}
                      placeholder="e.g. TRIPS ·"
                      onChange={e => handleUpdateItemField(item.id, "title", e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={s.label}>
                      Destination URL / Route
                    </label>
                    <input
                      type="text"
                      style={s.input}
                      value={item.link_url}
                      placeholder="e.g. /trips or /pages/special-tour"
                      onChange={e => handleUpdateItemField(item.id, "link_url", e.target.value)}
                    />
                  </div>
                </div>

                {/* Sub-Items section */}
                <div style={{ background: "#FAFAFA", border: `1px solid #EEEEEE`, borderRadius: 6, padding: "16px", marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: "0.8rem", fontWeight: 700, color: C.mid }}>
                        Sub-Menu Items ({item.sub?.length || 0})
                      </div>
                      <div style={{ fontSize: "0.72rem", color: C.muted }}>
                        Popup links shown on hover in vertical navigation bar
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddSubItem(item.id)}
                      style={{ ...s.btnGhost, height: 28, fontSize: "0.72rem" }}
                    >
                      + Add Sub-Item
                    </button>
                  </div>

                  {(!item.sub || item.sub.length === 0) ? (
                    <div style={{ fontSize: "0.75rem", color: C.subtle, fontStyle: "italic", padding: "8px 0" }}>
                      No sub-items. This menu item links directly to its destination URL.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {item.sub.map((sub, sIdx) => (
                        <div key={sIdx} style={{ display: "flex", alignItems: "center", gap: 8, background: C.white, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px" }}>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.subtle, width: 20 }}>
                            {sIdx + 1}.
                          </span>
                          <input
                            type="text"
                            style={{ ...s.input, height: 32, flex: 2, fontSize: "0.8rem" }}
                            placeholder={`Sub-Item Label (${selectedLang})`}
                            value={sub.label || ""}
                            onChange={e => handleUpdateSubItem(item.id, sIdx, "label", e.target.value)}
                          />
                          <input
                            type="text"
                            style={{ ...s.input, height: 32, flex: 2, fontSize: "0.8rem" }}
                            placeholder="Destination URL (e.g. /trips/next-departures)"
                            value={sub.to || ""}
                            onChange={e => handleUpdateSubItem(item.id, sIdx, "to", e.target.value)}
                          />
                          <input
                            type="text"
                            style={{ ...s.input, height: 32, flex: 1, fontSize: "0.8rem" }}
                            placeholder="Hash (e.g. newsletter)"
                            value={sub.hash || ""}
                            onChange={e => handleUpdateSubItem(item.id, sIdx, "hash", e.target.value)}
                          />
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() => handleMoveSubItem(item.id, sIdx, -1)}
                            style={{ ...s.btnIcon, width: 28, height: 28, opacity: sIdx === 0 ? 0.3 : 1 }}
                            title="Move Sub-Item Up"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === item.sub.length - 1}
                            onClick={() => handleMoveSubItem(item.id, sIdx, 1)}
                            style={{ ...s.btnIcon, width: 28, height: 28, opacity: sIdx === item.sub.length - 1 ? 0.3 : 1 }}
                            title="Move Sub-Item Down"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSubItem(item.id, sIdx)}
                            style={{ ...s.btnIcon, width: 28, height: 28, color: C.red }}
                            title="Remove Sub-Item"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Save button for this menu item */}
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveItem(item)}
                    style={{ ...s.btnPrimary, background: C.primary, opacity: isSaving ? 0.7 : 1 }}
                  >
                    {isSaving ? "Saving…" : `Save Item (${selectedLang})`}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
