import React, { useCallback, useEffect, useRef, useState } from "react"
import { X, Upload, Image as ImageIcon, Globe, Search, Check, Loader2, AlertCircle, Link as LinkIcon } from "lucide-react"
import { itineraryDocsApi, mediaApi } from "../lib/api"
import { formatDate } from "../utils/dates"

// ── Upload limits (from GET /upload/limits, so the UI states the server's limits) ──
const DEFAULT_LIMITS = { max_image_mb: 20, max_upload_mb: 100, heic_supported: false }
let limitsPromise = null

export function getUploadLimits() {
  if (!limitsPromise) {
    limitsPromise = mediaApi.limits()
      .then(l => ({ ...DEFAULT_LIMITS, ...(l || {}) }))
      .catch(() => {
        limitsPromise = null
        return DEFAULT_LIMITS
      })
  }
  return limitsPromise
}

export function useUploadLimits() {
  const [limits, setLimits] = useState(DEFAULT_LIMITS)
  useEffect(() => {
    let alive = true
    getUploadLimits().then(l => { if (alive) setLimits(l) })
    return () => { alive = false }
  }, [])
  return limits
}

const isHeic = (file) => /image\/hei[cf]/i.test(file?.type || "") || /\.(heic|heif)$/i.test(file?.name || "")

/** Error message for an image the server would reject, or null. */
export function validateImageFile(file, limits = DEFAULT_LIMITS) {
  if (!file) return "No file selected."
  if (isHeic(file) && !limits.heic_supported) {
    return `"${file.name}" is a HEIC/HEIF photo (iPhone), which web browsers can't show. Export it as JPEG or PNG (iPhone: Settings → Camera → Formats → Most Compatible) and upload it again.`
  }
  if (!(file.type || "").startsWith("image/") && !/\.(jpe?g|png|gif|webp)$/i.test(file.name || "")) {
    return `"${file.name}" is not an image. Use a JPG, PNG, WebP or GIF file.`
  }
  const max = Number(limits.max_image_mb) || DEFAULT_LIMITS.max_image_mb
  if (file.size > max * 1024 * 1024) {
    return `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB; images can be at most ${max} MB.`
  }
  return null
}

/** Error message for a document attachment the server would reject, or null. */
export function validateDocumentFile(file, limits = DEFAULT_LIMITS) {
  if (!file) return "No file selected."
  const max = Number(limits.max_upload_mb) || DEFAULT_LIMITS.max_upload_mb
  if (file.size > max * 1024 * 1024) {
    return `"${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB; files can be at most ${max} MB.`
  }
  return null
}

/** Validate then upload one image; resolves to the upload response ({ url, ... }). Never falls back to a data: URL. */
export async function uploadImageFile(file) {
  const limits = await getUploadLimits()
  const problem = validateImageFile(file, limits)
  if (problem) throw new Error(problem)
  const res = await itineraryDocsApi.upload(file)
  if (!res || !res.url) throw new Error(`"${file.name}" could not be uploaded.`)
  return res
}

const fmtSize = (n) => (!n ? "" : n >= 1024 * 1024 ? `${(n / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

const TABS = [
  { id: "upload", label: "Upload", icon: Upload },
  { id: "library", label: "Media library", icon: ImageIcon },
  { id: "website", label: "Website images", icon: Globe },
]

/**
 * Image picker for the itinerary builder and the library block editor.
 * Tabs: Upload (file, client-side type/size/HEIC checks) · Media library
 * (everything uploaded before, GET /upload/media) · Website images (trip
 * covers/galleries, destination covers, blog and Tours CMS images).
 *
 * onSelect(urls: string[]) receives one URL (multiple=false) or several.
 */
export default function MediaPicker({ open, onClose, onSelect, multiple = false, title = "Add image" }) {
  const limits = useUploadLimits()
  const [tab, setTab] = useState("upload")
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState("")
  const [debounced, setDebounced] = useState("")
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [uploads, setUploads] = useState([]) // [{ name, status: uploading|done|error, url?, error? }]
  const [urlInput, setUrlInput] = useState("")
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef(null)
  const reqId = useRef(0)

  useEffect(() => {
    if (!open) return
    setTab("upload")
    setSelected([])
    setSearch("")
    setDebounced("")
    setUploads([])
    setUrlInput("")
  }, [open])

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async (which, term, pageNo) => {
    const id = ++reqId.current
    setLoading(true)
    setLoadError("")
    try {
      const params = { search: term, page: pageNo, page_size: 40 }
      const res = which === "library"
        ? await mediaApi.list({ ...params, kind: "image" })
        : await mediaApi.websiteImages(params)
      if (id !== reqId.current) return
      const list = Array.isArray(res?.items) ? res.items : []
      setItems(prev => (pageNo === 1 ? list : [...prev, ...list]))
      setHasMore(Boolean(res?.has_more))
      setPage(pageNo)
    } catch (e) {
      if (id !== reqId.current) return
      setLoadError(e.message || "Could not load images.")
      if (pageNo === 1) setItems([])
    } finally {
      if (id === reqId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open || tab === "upload") return
    load(tab, debounced, 1)
  }, [open, tab, debounced, load])

  if (!open) return null

  const finish = (urls) => {
    const clean = urls.filter(Boolean)
    if (clean.length === 0) return
    onSelect(multiple ? clean : [clean[0]])
    onClose()
  }

  const toggle = (url) => {
    if (!multiple) {
      finish([url])
      return
    }
    setSelected(prev => (prev.includes(url) ? prev.filter(u => u !== url) : [...prev, url]))
  }

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || [])
    if (files.length === 0) return
    const chosen = multiple ? files : files.slice(0, 1)
    const rows = chosen.map(f => ({ name: f.name, status: "uploading" }))
    setUploads(rows)
    const urls = []
    for (let i = 0; i < chosen.length; i++) {
      const f = chosen[i]
      try {
        const res = await uploadImageFile(f)
        urls.push(res.url)
        setUploads(prev => prev.map((r, j) => (j === i ? { ...r, status: "done", url: res.url } : r)))
      } catch (e) {
        setUploads(prev => prev.map((r, j) => (j === i ? { ...r, status: "error", error: e.message || "Upload failed." } : r)))
      }
    }
    if (fileRef.current) fileRef.current.value = ""
    if (urls.length > 0 && urls.length === chosen.length) finish(urls)
    else if (urls.length > 0) setSelected(prev => [...prev, ...urls])
  }

  const overlay = { position: "fixed", inset: 0, zIndex: 2600, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }
  const tabBtn = (active) => ({
    display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", border: "none", borderBottom: active ? "2px solid #2563EB" : "2px solid transparent",
    background: "transparent", color: active ? "#2563EB" : "#475569", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit",
  })

  const grid = (
    <>
      <div style={{ position: "relative" }}>
        <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#64748B" }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={tab === "library" ? "Search uploaded images by file name…" : "Search by trip, destination or page…"}
          aria-label="Search images"
          style={{ width: "100%", height: 38, paddingLeft: 36, paddingRight: 12, border: "1px solid #CBD5E1", borderRadius: 8, fontSize: "0.85rem", boxSizing: "border-box", fontFamily: "inherit" }}
        />
      </div>
      {loadError && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#B91C1C", fontSize: "0.82rem" }}><AlertCircle size={14} /> {loadError}</div>
      )}
      <div data-testid="media-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(132px, 1fr))", gap: 10, overflowY: "auto", minHeight: 220, maxHeight: "48vh", paddingRight: 4 }}>
        {items.map((it) => {
          const isSel = selected.includes(it.url)
          return (
            <button
              key={it.url}
              type="button"
              onClick={() => toggle(it.url)}
              title={[it.title || it.filename, it.source_label, it.size ? fmtSize(it.size) : "", it.created_at ? formatDate(it.created_at) : ""].filter(Boolean).join(" · ")}
              style={{ position: "relative", padding: 0, border: isSel ? "2.5px solid #2563EB" : "1px solid #E2E8F0", borderRadius: 8, overflow: "hidden", background: "#F8FAFC", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}
            >
              <img src={it.url} alt={it.title || it.filename || ""} loading="lazy" referrerPolicy="no-referrer" style={{ width: "100%", height: 96, objectFit: "cover", display: "block" }} onError={e => { e.currentTarget.style.opacity = 0.25 }} />
              <div style={{ padding: "4px 6px", fontSize: "0.7rem", color: "#334155", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {it.title || it.filename || it.url.split("/").pop()}
              </div>
              <div style={{ padding: "0 6px 5px", fontSize: "0.64rem", color: "#94A3B8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {tab === "library" ? [fmtSize(it.size), it.width && it.height ? `${it.width}×${it.height}` : "", it.created_at ? formatDate(it.created_at) : ""].filter(Boolean).join(" · ") : it.source_label}
              </div>
              {isSel && (
                <span style={{ position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: "50%", background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Check size={14} /></span>
              )}
            </button>
          )
        })}
        {!loading && items.length === 0 && !loadError && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", color: "#64748B", fontSize: "0.85rem", padding: "40px 0" }}>
            {debounced ? `No images match "${debounced}".` : tab === "library" ? "No images uploaded yet." : "No website images found."}
          </div>
        )}
      </div>
      <div style={{ display: "flex", justifyContent: "center", minHeight: 30 }}>
        {loading ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#64748B", fontSize: "0.82rem" }}><Loader2 size={14} className="spin" /> Loading…</span>
        ) : hasMore ? (
          <button type="button" onClick={() => load(tab, debounced, page + 1)} style={{ padding: "6px 14px", border: "1px solid #CBD5E1", borderRadius: 6, background: "#fff", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>Load more</button>
        ) : null}
      </div>
    </>
  )

  return (
    <div style={overlay} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }} role="dialog" aria-modal="true" aria-label={title} data-testid="media-picker">
      <div style={{ background: "#fff", borderRadius: 12, width: 760, maxWidth: "100%", maxHeight: "92vh", display: "flex", flexDirection: "column", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.3)", fontFamily: "inherit" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px 0" }}>
          <span style={{ fontWeight: 700, fontSize: "1.02rem", color: "#0F172A" }}>{title}</span>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748B" }}><X size={20} /></button>
        </div>
        <div style={{ display: "flex", gap: 4, padding: "6px 14px 0", borderBottom: "1px solid #E2E8F0" }} role="tablist">
          {TABS.map(tb => {
            const Icon = tb.icon
            return (
              <button key={tb.id} type="button" role="tab" aria-selected={tab === tb.id} onClick={() => { setTab(tb.id); setItems([]); setSearch(""); setDebounced("") }} style={tabBtn(tab === tb.id)}>
                <Icon size={15} /> {tb.label}
              </button>
            )
          })}
        </div>

        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12, overflow: "hidden" }}>
          {tab === "upload" ? (
            <>
              <input ref={fileRef} type="file" accept="image/*" multiple={multiple} style={{ display: "none" }} onChange={e => handleFiles(e.target.files)} data-testid="media-picker-file" />
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files) }}
                style={{ border: `2px dashed ${dragOver ? "#2563EB" : "#CBD5E1"}`, background: dragOver ? "#EFF6FF" : "#F8FAFC", borderRadius: 12, padding: "34px 16px", textAlign: "center", cursor: "pointer" }}
              >
                <Upload size={26} color="#2563EB" />
                <div style={{ fontWeight: 600, color: "#1E293B", marginTop: 8 }}>{multiple ? "Choose or drop images" : "Choose or drop an image"}</div>
                <div style={{ fontSize: "0.78rem", color: "#64748B", marginTop: 4 }} data-testid="media-picker-limit">
                  JPG, PNG, WebP or GIF · max {limits.max_image_mb} MB per image{limits.heic_supported ? "" : " · HEIC (iPhone) not supported"}
                </div>
              </div>
              {uploads.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }} data-testid="media-picker-uploads">
                  {uploads.map((u, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.82rem", color: u.status === "error" ? "#B91C1C" : "#334155" }}>
                      {u.status === "uploading" ? <Loader2 size={14} className="spin" /> : u.status === "done" ? <Check size={14} color="#16A34A" /> : <AlertCircle size={14} />}
                      <span style={{ fontWeight: 600 }}>{u.name}</span>
                      <span>{u.status === "uploading" ? "Uploading…" : u.status === "done" ? "Uploaded" : u.error}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ borderTop: "1px solid #F1F5F9", paddingTop: 12 }}>
                <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#475569", display: "block", marginBottom: 6 }}>Or use an image address (URL)</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <div style={{ position: "relative", flex: 1 }}>
                    <LinkIcon size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                    <input value={urlInput} onChange={e => setUrlInput(e.target.value)} placeholder="https://…/photo.jpg" style={{ width: "100%", height: 36, paddingLeft: 30, border: "1px solid #CBD5E1", borderRadius: 8, fontSize: "0.85rem", boxSizing: "border-box", fontFamily: "inherit" }} />
                  </div>
                  <button
                    type="button"
                    disabled={!/^https?:\/\/\S+$/i.test(urlInput.trim())}
                    onClick={() => finish([urlInput.trim()])}
                    style={{ height: 36, padding: "0 14px", borderRadius: 8, border: "none", background: /^https?:\/\/\S+$/i.test(urlInput.trim()) ? "#2563EB" : "#CBD5E1", color: "#fff", fontWeight: 600, cursor: "pointer", fontSize: "0.82rem" }}
                  >
                    Use URL
                  </button>
                </div>
              </div>
            </>
          ) : grid}
        </div>

        {multiple && tab !== "upload" && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderTop: "1px solid #E2E8F0", background: "#F8FAFC", borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }}>
            <span style={{ fontSize: "0.8rem", color: "#64748B" }}>{selected.length} selected</span>
            <button
              type="button"
              disabled={selected.length === 0}
              onClick={() => finish(selected)}
              data-testid="media-picker-confirm"
              style={{ height: 36, padding: "0 16px", borderRadius: 8, border: "none", background: selected.length ? "#2563EB" : "#CBD5E1", color: "#fff", fontWeight: 600, cursor: selected.length ? "pointer" : "not-allowed", fontSize: "0.85rem" }}
            >
              Add {selected.length || ""} image{selected.length === 1 ? "" : "s"}
            </button>
          </div>
        )}
      </div>
      <style>{`.spin{animation:mpspin 1s linear infinite}@keyframes mpspin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
