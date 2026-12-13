import { useId, useMemo, useState } from "react"

// Drag & drop / click-to-browse image (or video) field with a preview.
// Extracted from ContentPage.jsx (client feedback 05/12) so the custom page
// editor, the SEO editor and the city details card share it. The parent does
// the upload: `onChange(File)` for a new file, `onChange(null)` for "Remove".
//
// Optional:
//   prompt   — main line of the empty state (default: "Drag & drop your cover image here")
//   compact  — smaller box / preview (for cards and repeated items)

const C = {
  primary: "#2563EB",
  dark: "#111827", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB",
  red: "#EF4444",
}

const btnGhost = { height: 36, padding: "0 18px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: "#374151", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }

export default function ImageDropzone({ value, onChange, uploading, label = "Cover Image", isVideo = false, module, prompt, compact = false }) {
  const [dragActive, setDragActive] = useState(false)

  const resolvedValue = useMemo(() => {
    if (!value) return ""
    if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:")) {
      return value
    }
    // relative asset paths need to point to the correct frontend module port
    const prefix = module === "tours" ? "http://localhost:5174" : "http://localhost:8080"
    return `${prefix}${value.startsWith("/") ? "" : "/"}${value}`
  }, [value, module])

  // Must be unique per instance, not derived from `label` — multiple
  // dropzones on one page (e.g. repeated items) commonly share the same
  // label, and a duplicate DOM id makes getElementById always resolve to
  // the FIRST matching input, silently redirecting every other dropzone's
  // click/upload to that one field.
  const inputId = `file-input-${useId()}`
  const openPicker = () => { const el = document.getElementById(inputId); if (el) el.click() }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (uploading) return
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onChange(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      onChange(e.target.files[0])
    }
    // Choosing the same file again (after "Remove") must fire onChange again.
    e.target.value = ""
  }

  const dropzoneStyle = {
    width: "100%",
    minHeight: compact ? 104 : 140,
    border: dragActive ? `2.5px dashed ${C.primary}` : `2.5px dashed ${C.border}`,
    borderRadius: 12,
    background: dragActive ? "#EDFDFE" : C.bg,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "all 0.23s cubic-bezier(0.4, 0, 0.2, 1)",
    padding: compact ? 14 : 24,
    boxSizing: "border-box",
    position: "relative",
    overflow: "hidden",
  }

  return (
    <div
      style={dropzoneStyle}
      aria-label={label}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={openPicker}
      onMouseEnter={e => {
        if (!dragActive && !value) {
          e.currentTarget.style.borderColor = C.primary
          e.currentTarget.style.background = "#F2FDFE"
        }
      }}
      onMouseLeave={e => {
        if (!dragActive && !value) {
          e.currentTarget.style.borderColor = C.border
          e.currentTarget.style.background = C.bg
        }
      }}
    >
      <input
        type="file"
        id={inputId}
        accept={isVideo ? "video/*" : "image/*"}
        style={{ display: "none" }}
        onChange={handleChange}
        disabled={uploading}
      />
      {uploading ? (
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div className="spinner-loader" style={{ width: 28, height: 28, border: `3px solid rgba(37, 99, 235, 0.15)`, borderTop: `3px solid ${C.primary}`, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}} />
          <span style={{ fontSize: "0.8rem", color: C.muted, fontWeight: 600, fontFamily: "inherit" }}>
            {isVideo ? "Uploading cover video..." : "Uploading cover image..."}
          </span>
        </div>
      ) : resolvedValue ? (
        <div style={{ width: "100%", position: "relative", borderRadius: 8, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center" }} onClick={e => e.stopPropagation()}>
          {(isVideo || /\.(mp4|mov|webm|m4v|ogv)(\?|#|$)/i.test(resolvedValue)) ? (
            <video src={resolvedValue} controls style={{ maxWidth: "100%", maxHeight: compact ? 150 : 200, borderRadius: 8, display: "block" }} />
          ) : (
            <img src={resolvedValue} alt="Preview" style={{ maxWidth: "100%", maxHeight: compact ? 150 : 200, objectFit: "contain", borderRadius: 8, display: "block" }} />
          )}
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, opacity: 0, transition: "opacity 0.2s" }} onMouseEnter={e => e.currentTarget.style.opacity = 1} onMouseLeave={e => e.currentTarget.style.opacity = 0}>
            <button type="button" onClick={openPicker} style={{ ...btnGhost, background: "#fff", color: C.dark, border: "none", fontSize: "0.76rem", padding: "8px 16px", height: "auto", fontWeight: 700, borderRadius: 6 }}>
              {isVideo ? "Change Video" : "Change Image"}
            </button>
            <button type="button" onClick={() => onChange(null)} style={{ ...btnGhost, background: C.red, color: "#fff", border: "none", fontSize: "0.76rem", padding: "8px 16px", height: "auto", fontWeight: 700, borderRadius: 6 }}>
              Remove
            </button>
          </div>
        </div>

      ) : (
        <div style={{ textAlign: "center", pointerEvents: "none", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <svg width={compact ? 28 : 38} height={compact ? 28 : 38} viewBox="0 0 24 24" fill="none" stroke={dragActive ? C.primary : C.subtle} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: compact ? 8 : 12, transition: "stroke 0.2s" }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: dragActive ? C.primary : C.dark, marginBottom: 4, transition: "color 0.2s" }}>
            {prompt || `Drag & drop your cover ${isVideo ? "video" : "image"} here`}
          </div>
          <div style={{ fontSize: "0.75rem", color: C.muted, fontWeight: 500 }}>
            or <span style={{ color: C.primary, fontWeight: 700 }}>browse your device</span>
          </div>
          <div style={{ fontSize: "0.68rem", color: C.subtle, marginTop: 8, letterSpacing: "0.02em" }}>
            {isVideo ? "Supports MP4, MOV, WEBM (Max 100MB) · iPhone videos are converted so every browser can play them" : "JPG, PNG, WebP, GIF, AVIF or SVG · max 20 MB · iPhone HEIC photos are converted"}
          </div>
        </div>
      )}
    </div>
  )
}
