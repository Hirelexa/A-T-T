import React, { useState, useRef, useEffect } from "react"
import { useLanguage } from "../i18n"
import { Globe, Check, ChevronDown } from "lucide-react"

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "pt", label: "Português" },
  { code: "ca", label: "Català" },
]

export default function LanguageSelector({ dark = false }) {
  const { language, setLanguage } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const activeLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0]

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div ref={dropdownRef} style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          height: 32,
          padding: "0 12px",
          borderRadius: 8,
          background: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.03)",
          border: dark ? "1px solid rgba(255,255,255,0.15)" : "1px solid rgba(0,0,0,0.08)",
          color: dark ? "#fff" : "#1F2937",
          fontSize: "0.8rem",
          fontWeight: 600,
          cursor: "pointer",
          transition: "all 0.2s",
          outline: "none",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = dark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.06)"
        }}
        onMouseLeave={(e) => {
          if (!isOpen) {
            e.currentTarget.style.background = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.03)"
          }
        }}
      >
        <Globe size={14} style={{ opacity: 0.8 }} />
        <span>{activeLang.label}</span>
        <ChevronDown size={12} style={{ marginLeft: 2, opacity: 0.6 }} />
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            right: 0,
            marginTop: 6,
            width: 150,
            background: "#fff",
            borderRadius: 8,
            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
            border: "1px solid #e5e7eb",
            padding: "4px 0",
            zIndex: 99999,
          }}
        >
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === language
            return (
              <button
                key={lang.code}
                onClick={() => {
                  setLanguage(lang.code)
                  setIsOpen(false)
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                  background: "none",
                  border: "none",
                  color: isSelected ? "#2563EB" : "#4B5563",
                  fontSize: "0.8rem",
                  fontWeight: isSelected ? 600 : 500,
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "background 0.15s, color 0.15s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "#f3f4f6"
                  if (!isSelected) e.currentTarget.style.color = "#1F2937"
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "none"
                  if (!isSelected) e.currentTarget.style.color = "#4B5563"
                }}
              >
                <span>{lang.label}</span>
                {isSelected && <Check size={12} strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
