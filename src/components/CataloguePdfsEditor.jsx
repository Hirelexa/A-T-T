import { useState, useEffect, useId } from "react"
import { FileText, Upload, Trash2, ExternalLink } from "lucide-react"
import { cmsPagesApi, itineraryDocsApi } from "../lib/api"
import { C, s } from "./adminUi"

// Trips catalogue PDF, one file per website language.
// Stored in the section's language-independent `media_json` as
//   {"pdfs": {"ENG": url|null, "ESP": url|null, "FRA": url|null}}
// and `image_url` keeps the English URL for older readers (legacy field).
export const CATALOGUE_PDF_LANGS = [
  { code: "ENG", label: "English" },
  { code: "ESP", label: "Spanish" },
  { code: "FRA", label: "French" },
]

function parseMedia(raw) {
  if (!raw) return {}
  if (typeof raw === "object") return raw
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function readCataloguePdfs(section) {
  const media = parseMedia(section?.media_json)
  const src = media.pdfs && typeof media.pdfs === "object" ? media.pdfs : {}
  const pdfs = {}
  for (const { code } of CATALOGUE_PDF_LANGS) pdfs[code] = src[code] || null
  // Legacy: before per-language PDFs, the single (English) PDF lived in image_url.
  if (!media.pdfs && section?.image_url) pdfs.ENG = section.image_url
  return { media, pdfs }
}

function fileName(url) {
  try {
    return decodeURIComponent(String(url).split("?")[0].split("/").pop() || "catalogue.pdf")
  } catch {
    return String(url).split("/").pop() || "catalogue.pdf"
  }
}

function PdfSlot({ lang, url, uploading, disabled, onUpload, onRemove, fallbackNote }) {
  const inputId = `catalogue-pdf-${useId()}`
  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 14px", background: url ? "#fff" : C.bg }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: "0.78rem", fontWeight: 700, color: C.dark }}>{lang.label}</span>
        <span style={{ fontSize: "0.64rem", fontWeight: 700, color: C.subtle, letterSpacing: "0.04em" }}>{lang.code}</span>
      </div>

      {url ? (
        <a href={url} target="_blank" rel="noreferrer" title={url} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.76rem", color: C.primary, textDecoration: "none", marginBottom: 10, minWidth: 0 }}>
          <FileText size={14} style={{ flexShrink: 0, color: "#B91C1C" }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fileName(url)}</span>
          <ExternalLink size={12} style={{ flexShrink: 0 }} />
        </a>
      ) : (
        <div style={{ fontSize: "0.74rem", color: C.subtle, marginBottom: 10, lineHeight: 1.4 }}>{fallbackNote}</div>
      )}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input
          id={inputId}
          type="file"
          accept="application/pdf,.pdf"
          style={{ display: "none" }}
          disabled={disabled}
          onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) onUpload(file)
          }}
        />
        <label
          htmlFor={inputId}
          style={{ ...s.btnGhost, height: 30, fontSize: "0.72rem", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1 }}
        >
          <Upload size={13} /> {uploading ? "Uploading…" : url ? "Replace" : "Upload PDF"}
        </label>
        {url && (
          <button type="button" onClick={onRemove} disabled={disabled} style={{ ...s.btnGhost, height: 30, fontSize: "0.72rem", color: C.redText }}>
            <Trash2 size={13} /> Remove
          </button>
        )}
      </div>
    </div>
  )
}

export default function CataloguePdfsEditor({ section, pageSlug = "home", sectionKey = "catalogue_download", api = cmsPagesApi, onSaved, showToast }) {
  const [state, setState] = useState(() => readCataloguePdfs(section))
  const [busyLang, setBusyLang] = useState(null)

  // Re-sync whenever the page is (re)loaded.
  useEffect(() => {
    setState(readCataloguePdfs(section))
  }, [section])

  const toast = (msg, ok = true) => { if (showToast) showToast(msg, ok) }

  const save = (nextPdfs) => {
    const media = { ...state.media, pdfs: nextPdfs }
    const payload = { media_json: JSON.stringify(media), image_url: nextPdfs.ENG || "" }
    // media_json is language-independent; saved through the English version.
    return api.updateSection(pageSlug, sectionKey, payload, "ENG").then(() => {
      setState({ media, pdfs: nextPdfs })
      if (onSaved) onSaved()
    })
  }

  const handleUpload = (code, file) => {
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "")
    if (!isPdf) { toast("Please choose a PDF file", false); return }
    setBusyLang(code)
    itineraryDocsApi.upload(file)
      .then(res => {
        if (!res?.url) throw new Error("Upload failed")
        return save({ ...state.pdfs, [code]: res.url })
      })
      .then(() => toast(`${CATALOGUE_PDF_LANGS.find(l => l.code === code)?.label || code} PDF uploaded and saved`))
      .catch(err => toast(err.message || "Upload failed", false))
      .finally(() => setBusyLang(null))
  }

  const handleRemove = (code) => {
    const label = CATALOGUE_PDF_LANGS.find(l => l.code === code)?.label || code
    if (!window.confirm(`Remove the ${label} catalogue PDF?`)) return
    setBusyLang(code)
    save({ ...state.pdfs, [code]: null })
      .then(() => toast(`${label} PDF removed`))
      .catch(err => toast(err.message || "Remove failed", false))
      .finally(() => setBusyLang(null))
  }

  const hasAny = CATALOGUE_PDF_LANGS.some(l => state.pdfs[l.code])

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
        {CATALOGUE_PDF_LANGS.map(lang => (
          <PdfSlot
            key={lang.code}
            lang={lang}
            url={state.pdfs[lang.code]}
            uploading={busyLang === lang.code}
            disabled={!!busyLang}
            onUpload={(file) => handleUpload(lang.code, file)}
            onRemove={() => handleRemove(lang.code)}
            fallbackNote={lang.code === "ENG"
              ? (hasAny ? "No English PDF — add one: it is the fallback for languages without their own file." : "No PDF uploaded — visitors still give their email, and the email contains a link to the catalogue page instead.")
              : (state.pdfs.ENG ? "No PDF — the English one is sent." : "No PDF.")}
          />
        ))}
      </div>
      {hasAny && !state.pdfs.ENG && (
        <div style={{ fontSize: "0.72rem", color: C.yellowText, background: C.yellowBg, borderRadius: 6, padding: "6px 10px", marginTop: 10 }}>
          Upload an English PDF too: visitors on a language without its own file get the English one.
        </div>
      )}
      <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 8 }}>
        Files are saved as soon as they are uploaded and are the same whichever editing language is selected above.
      </div>
    </div>
  )
}
