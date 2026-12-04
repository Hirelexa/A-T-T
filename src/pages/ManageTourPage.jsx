import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { useLanguage } from "../i18n"
import { BookingFormDetails, participantExtras } from "../components/FormFieldDetails"
import { tripsApi, bookingsApi, crmApi, inquiriesApi, translationsApi } from "../lib/api"
import { translateTour, SUPPORTED_LANGUAGES, translationSource, translationSourceNote } from "../lib/translator"
import { brevoTransactionalApi } from "../lib/brevoApi"
import { getEffectiveTripStatus } from "../features/my-trips/utils/tripUtils"
import { TourBookingCalendar } from "../features/tours/TourBookingCalendar"
import { isoList, pruneForSave, toIsoDay } from "../features/tours/tourCalendar"
import {
  ArrowLeft,
  Users,
  Calendar,
  Euro,
  Search,
  Mail,
  X,
  Briefcase,
  Globe,
  DollarSign,
  Eye,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Check,
} from "lucide-react"

const C = {
  primary: "#2563EB",
  dark: "#1F2937",
  mid: "#4B5563",
  muted: "#6B7280",
  subtle: "#9CA3AF",
  border: "#E5E7EB",
  bg: "#F9FAFB",
  white: "#fff",
  green: "#10B981",
  red: "#EF4444",
}

const SOURCE_NOTE_TONES = {
  original: { background: "#F0FDF4", border: "1px solid #86EFAC", color: "#166534" },
  draft: { background: "#FFFBEB", border: "1px solid #FCD34D", color: "#92400E" },
  manual: { background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF" },
}

const s = {
  cardFlat: { background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.02)" },
  btnPrimary: { display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 18px", borderRadius: 8, background: C.primary, color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" },
  btnSecondary: { display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, background: "#fff", color: C.mid, border: `1px solid ${C.border}`, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" },
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", background: "#fff" },
  badge: (color) => {
    const map = {
      green: { bg: "#DEF7EC", text: "#03543F" },
      red: { bg: "#FDE8E8", text: "#9B1C1C" },
      blue: { bg: "#E1EFFE", text: "#1E429F" },
      yellow: { bg: "#FEF08A", text: "#854D0E" },
      gray: { bg: "#F3F4F6", text: "#374151" },
    }
    const c = map[color] || map.gray
    return { display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600, background: c.bg, color: c.text }
  },
  tab: (active) => ({
    padding: "10px 16px",
    border: "none",
    borderBottom: active ? `2px solid ${C.primary}` : "2px solid transparent",
    background: "none",
    color: active ? C.primary : C.muted,
    fontWeight: 600,
    fontSize: "0.85rem",
    fontFamily: "inherit",
    cursor: "pointer",
  }),
}

const BOOKING_STATUS_COLOR = { pending: "yellow", confirmed: "green", completed: "blue", cancelled: "red" }

function fmtMoney(n) {
  const v = Number(n || 0)
  return `€${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtDate(d) {
  if (!d) return "—"
  try { return new Date(d).toLocaleDateString() } catch { return "—" }
}

function Modal({ show, onClose, title, children, width = 640 }) {
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.15)" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>
          <h2 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 0 }}><X size={18} /></button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  )
}

function TripTranslationsModal({ trip, onClose, showToast }) {
  const [targetLang, setTargetLang] = useState("es")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  
  const [titleTrans, setTitleTrans] = useState("")
  const [destTrans, setDestTrans] = useState("")
  const [descTrans, setDescTrans] = useState("")
  const [highlightsTrans, setHighlightsTrans] = useState("")
  // Source of the text in the editor: the stored entry's source ("wp:<domain>", "manual", "mt",
  // "" = legacy) or "mt-new" for a machine translation generated here and not saved yet.
  const [entrySource, setEntrySource] = useState("")
  const sourceNote = translationSourceNote(entrySource)

  const loadTranslations = useCallback(async (langToLoad) => {
    if (!trip) return
    const lang = langToLoad || targetLang
    setLoading(true)

    try {
      let meta = {}
      if (trip.trip_metadata) {
        try {
          meta = typeof trip.trip_metadata === "string" ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
        } catch {}
      }

      const saved = meta.translations?.[lang]
      if (saved && (saved.title || saved.description)) {
        setTitleTrans(saved.title || "")
        setDestTrans(saved.city || saved.destination || "")
        setDescTrans(Array.isArray(saved.description) ? saved.description.join("\n\n") : (saved.description || ""))
        setHighlightsTrans(Array.isArray(saved.highlights) ? saved.highlights.join("\n") : (saved.highlights || ""))
        setEntrySource(translationSource(saved))
        setLoading(false)
        return
      }

      // If not yet saved, generate translation
      const translated = await translateTour({
        title: trip.title || "",
        destination: trip.destination || trip.city || "",
        city: trip.destination || trip.city || "",
        description: trip.description || "",
        highlights: meta.highlights || [],
      }, lang)

      setTitleTrans(translated.title || "")
      setDestTrans(translated.city || "")
      setDescTrans(translated.description || "")
      setHighlightsTrans(Array.isArray(translated.highlights) ? translated.highlights.join("\n") : "")
      setEntrySource("mt-new")
    } catch (e) {
      showToast(e.message || "Failed to load translations", "error")
    } finally {
      setLoading(false)
    }
  }, [trip, targetLang, showToast])

  useEffect(() => {
    loadTranslations(targetLang)
  }, [targetLang, loadTranslations])

  const handleRegenerate = async () => {
    if (!trip) return
    if (entrySource.startsWith("wp:") && !window.confirm(`This replaces the original text from ${entrySource.slice(3)} in the editor with a machine translation of the English text. Continue?`)) return
    setLoading(true)
    try {
      let meta = {}
      if (trip.trip_metadata) {
        try {
          meta = typeof trip.trip_metadata === "string" ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
        } catch {}
      }
      const translated = await translateTour({
        title: trip.title || "",
        destination: trip.destination || trip.city || "",
        city: trip.destination || trip.city || "",
        description: trip.description || "",
        highlights: meta.highlights || [],
      }, targetLang)

      setTitleTrans(translated.title || "")
      setDestTrans(translated.city || "")
      setDescTrans(translated.description || "")
      setHighlightsTrans(Array.isArray(translated.highlights) ? translated.highlights.join("\n") : "")
      setEntrySource("mt-new")
      showToast(`Regenerated ${SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label} translation preview`)
    } catch (e) {
      showToast(e.message || "Failed to regenerate translation", "error")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!trip) return
    setSaving(true)
    try {
      let meta = {}
      if (trip.trip_metadata) {
        try {
          meta = typeof trip.trip_metadata === "string" ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
        } catch {}
      }

      const highlightsArr = highlightsTrans
        .split("\n")
        .map(h => h.trim())
        .filter(Boolean)

      meta.translations = meta.translations || {}
      // Staff-reviewed text: shown on the website and never replaced by save-time
      // machine translation. Other keys (source_url, imported_at…) are kept.
      meta.translations[targetLang] = {
        ...(meta.translations[targetLang] || {}),
        title: titleTrans.trim(),
        city: destTrans.trim(),
        destination: destTrans.trim(),
        description: descTrans.trim(),
        highlights: highlightsArr,
        source: "manual",
      }

      const updatedMetaStr = JSON.stringify(meta)
      await tripsApi.update(trip.id, {
        trip_metadata: updatedMetaStr,
      })
      trip.trip_metadata = updatedMetaStr

      try {
        await Promise.all([
          trip.title ? translationsApi.update(trip.title, targetLang, titleTrans) : null,
          (trip.destination || trip.city) ? translationsApi.update(trip.destination || trip.city, targetLang, destTrans) : null,
          trip.description ? translationsApi.update(trip.description, targetLang, descTrans) : null,
        ])
      } catch {}

      const langObj = SUPPORTED_LANGUAGES.find(l => l.code === targetLang)
      showToast(`Translations saved for ${langObj?.label || targetLang} in database.`)
      onClose()
    } catch (e) {
      showToast(e.message || "Failed to save translations", "error")
    } finally {
      setSaving(false)
    }
  }

  if (!trip) return null

  return (
    <Modal
      show={!!trip}
      onClose={onClose}
      title={`Review & Edit Tour Translations: ${trip.title}`}
      width={720}
    >
      <div style={{ marginBottom: 16, padding: "12px 16px", background: "#F0FDFA", border: "1px solid #2563EB", borderRadius: 8, fontSize: "0.82rem", color: "#03543F" }}>
        <strong><Globe size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />Multilingual Tour Content:</strong> Each language shows the original text from its own website when one was imported. Machine translations are drafts and are <strong>not shown on the website</strong>; the text you save here is what the website shows in that language.
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {SUPPORTED_LANGUAGES.map(lang => (
          <button
            key={lang.code}
            type="button"
            onClick={() => setTargetLang(lang.code)}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              background: targetLang === lang.code ? "#2563EB" : "#fff",
              color: targetLang === lang.code ? "#fff" : C.dark,
              border: `1px solid ${targetLang === lang.code ? "#2563EB" : C.border}`,
              fontWeight: 600,
              fontSize: "0.85rem",
              cursor: "pointer",
            }}
          >
            {lang.label} ({lang.code})
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>
          Translating and loading content for {SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label}...
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {sourceNote && (
            <div style={{ padding: "10px 14px", borderRadius: 8, fontSize: "0.8rem", lineHeight: 1.45, ...SOURCE_NOTE_TONES[sourceNote.tone] }}>
              {sourceNote.text}
            </div>
          )}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.mid, textTransform: "uppercase" }}>
                Tour Title ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
              </label>
              <button
                type="button"
                onClick={handleRegenerate}
                style={{ background: "none", border: "none", color: C.primary, fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                title="Re-run AI translation from English source"
              >
                <RefreshCw size={12} /> Re-translate
              </button>
            </div>
            <input
              type="text"
              style={s.input}
              value={titleTrans}
              onChange={e => setTitleTrans(e.target.value)}
              placeholder="Translated Title"
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", marginBottom: 6 }}>
              City / Destination ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
            </label>
            <input
              type="text"
              style={s.input}
              value={destTrans}
              onChange={e => setDestTrans(e.target.value)}
              placeholder="Translated City"
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", marginBottom: 6 }}>
              Tour Description ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
            </label>
            <textarea
              style={{ ...s.input, height: "auto", minHeight: 120, padding: "10px 12px", resize: "vertical" }}
              rows={5}
              value={descTrans}
              onChange={e => setDescTrans(e.target.value)}
              placeholder="Translated Description"
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", marginBottom: 6 }}>
              Key Highlights ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label}) - one per line
            </label>
            <textarea
              style={{ ...s.input, height: "auto", minHeight: 100, padding: "10px 12px", resize: "vertical" }}
              rows={4}
              value={highlightsTrans}
              onChange={e => setHighlightsTrans(e.target.value)}
              placeholder={"Architectural icon 1\nHistorical walking tour\nExpert local architect guide"}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
            <button
              type="button"
              onClick={onClose}
              style={s.btnSecondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              style={s.btnPrimary}
            >
              {saving ? "Saving…" : `Save ${SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label} Translation`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function parseInquiryToTourBooking(inquiry, currentTourId, currentTourTitle, currentTourCity) {
  if (!inquiry) return null;
  const msg = inquiry.message || inquiry.notes || "";
  const isBooking = msg.includes("--- TOUR BOOKING DETAILS ---") || msg.includes("Booking ID:") || (inquiry.inquiryType && inquiry.inquiryType.toLowerCase().includes("tour booking"));

  if (!isBooking) return null;

  // Check Tour ID or title match
  const tourIdMatch = msg.match(/Tour ID:\s*([^\n]+)/i);
  const tourIdInMsg = tourIdMatch ? tourIdMatch[1].trim() : "";

  const matchesId = currentTourId && tourIdInMsg && (String(tourIdInMsg) === String(currentTourId));
  const matchesCity = currentTourCity && inquiry.city && (inquiry.city.toLowerCase() === currentTourCity.toLowerCase());
  const matchesTitle = currentTourTitle && msg.toLowerCase().includes(currentTourTitle.toLowerCase());
  const matchesDestination = currentTourCity && msg.toLowerCase().includes(currentTourCity.toLowerCase());

  if (!matchesId && !matchesCity && !matchesTitle && !matchesDestination) {
    return null;
  }

  const bookingIdMatch = msg.match(/Booking ID:\s*(G[0-9]+)/i);
  const dateMatch = msg.match(/Date:\s*([^\n]+)/i);
  const packageMatch = msg.match(/Duration Package:\s*([^\n]+)/i);
  const peopleMatch = msg.match(/People:\s*([0-9]+)/i);
  const payMethodMatch = msg.match(/Payment Method:\s*([^\n]+)/i);
  const totalMatch = msg.match(/Total Amount Paid\/Due:\s*€?\s*([0-9.,]+)/i);
  const billingAddrMatch = msg.match(/Billing Address:\s*([^\n]+)/i);
  const vatMatch = msg.match(/VAT Number:\s*([^\n]+)/i);
  const passportMatch = msg.match(/Passport Number:\s*([^\n]+)/i);

  const numPeople = peopleMatch ? Number(peopleMatch[1]) : (inquiry.groupSize || 2);
  const totalPrice = totalMatch ? parseFloat(totalMatch[1].replace(",", ".")) : 408.80;
  const isBank = payMethodMatch ? payMethodMatch[1].toLowerCase().includes("bank") : false;

  const fullName = inquiry.name || `${inquiry.firstName || ""} ${inquiry.lastName || ""}`.trim() || "Customer";

  return {
    id: bookingIdMatch ? bookingIdMatch[1] : (inquiry.id ? `G${inquiry.id}` : `G${Math.floor(100000 + Math.random()*900000)}`),
    customer: {
      full_name: fullName,
      email: inquiry.email || "—",
      phone: inquiry.phone || "—",
    },
    customer_id: inquiry.email,
    package_name: packageMatch ? packageMatch[1] : "4h Tour",
    total_price: totalPrice,
    deposit_paid: isBank ? 0 : totalPrice,
    balance_due: isBank ? totalPrice : 0,
    status: isBank ? "pending" : "confirmed",
    created_at: inquiry.createdAt || new Date().toISOString(),
    notes: msg,
    numPeople: numPeople,
    billingAddress: billingAddrMatch ? (billingAddrMatch[1] !== "N/A" ? billingAddrMatch[1] : "") : "",
    vatNumber: vatMatch ? (vatMatch[1] !== "N/A" ? vatMatch[1] : "") : "",
    passportNumber: passportMatch ? (passportMatch[1] !== "N/A" ? passportMatch[1] : "") : "",
    paymentMethod: payMethodMatch ? payMethodMatch[1] : "Credit Card",
    date: dateMatch ? dateMatch[1] : "",
  };
}

async function getInquiriesAndLocalBookingsForTour(tourId, tourTitle, tourCity) {
  const results = [];
  const seenIds = new Set();

  // 1. Read from inquiriesApi
  try {
    const res = await inquiriesApi.list();
    const list = Array.isArray(res) ? res : (res?.data || []);
    list.forEach(i => {
      const parsed = parseInquiryToTourBooking(i, tourId, tourTitle, tourCity);
      if (parsed && !seenIds.has(parsed.id)) {
        seenIds.add(parsed.id);
        results.push(parsed);
      }
    });
  } catch (e) {
    console.error("Error loading inquiries for tour", e);
  }

  // 2. Read from localStorage (written when traveler books on public website http://localhost:5174)
  try {
    const localStr = localStorage.getItem("artch_tour_bookings");
    if (localStr) {
      const list = JSON.parse(localStr);
      list.forEach(b => {
        const match =
          (b.tourId && String(b.tourId) === String(tourId)) ||
          (b.tourTitle && tourTitle && b.tourTitle.toLowerCase().includes(tourTitle.toLowerCase())) ||
          (b.tourCity && tourCity && b.tourCity.toLowerCase() === tourCity.toLowerCase());

        if (match && !seenIds.has(b.id)) {
          seenIds.add(b.id);
          results.push({
            id: b.id,
            customer: {
              full_name: b.fullName || "Customer",
              email: b.email || "—",
              phone: b.phone || "—",
            },
            customer_id: b.email,
            package_name: b.package || `${b.packageType || "4h"} Tour`,
            total_price: b.totalPrice || b.subtotal || 400,
            deposit_paid: b.depositPaid !== undefined ? b.depositPaid : (b.status === "confirmed" ? b.totalPrice : 0),
            balance_due: b.balanceDue !== undefined ? b.balanceDue : (b.status === "confirmed" ? 0 : b.totalPrice),
            status: b.status || (b.paymentMethod === "bank" ? "pending" : "confirmed"),
            created_at: b.createdAt || new Date().toISOString(),
            notes: b.comments || "",
            numPeople: b.numPeople || 1,
            billingAddress: b.billingAddress || "",
            vatNumber: b.vatNumber || "",
            passportNumber: b.passportNumber || "",
            paymentMethod: b.paymentMethod || "Credit Card",
            date: b.date || "",
          });
        }
      });
    }
  } catch (e) {
    console.error("Failed to read local tour bookings", e);
  }

  return results;
}

// ════════════════════════════════════════
//  SUMMARY PANEL FOR TOUR
// ════════════════════════════════════════
function TourSummaryPanel({ summary, onOpenTranslate }) {
  const { t } = useLanguage()
  if (!summary) return null
  const tiles = [
    { label: t("manage.tab_participants", "Participants"), value: summary.participant_count ?? 0, icon: Users },
    { label: t("manage.tab_bookings", "Bookings"), value: summary.booking_count ?? 0, icon: Briefcase },
    { label: t("manage.expected_amount", "Expected Amount"), value: fmtMoney(summary.expected_amount), icon: Euro },
    { label: t("manage.amount_paid", "Amount Paid"), value: fmtMoney(summary.amount_paid), icon: Euro },
    { label: t("manage.amount_pending", "Amount Pending"), value: fmtMoney(summary.amount_pending), icon: Euro },
  ]
  return (
    <div style={{ ...s.cardFlat, padding: 20, marginBottom: 24, display: "flex", gap: 20, alignItems: "flex-start" }}>
      {summary.cover_image && (
        <img src={summary.cover_image} alt={summary.title} style={{ width: 160, height: 110, objectFit: "cover", borderRadius: 10, flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: C.dark }}>{summary.title}</h1>
            <span style={s.badge(getEffectiveTripStatus(summary) === "active" || getEffectiveTripStatus(summary) === "upcoming" ? "green" : getEffectiveTripStatus(summary) === "archived" || getEffectiveTripStatus(summary) === "cancelled" ? "red" : "blue")}>
              {getEffectiveTripStatus(summary) === "archived" ? "deactivated" : getEffectiveTripStatus(summary)}
            </span>
          </div>

          {onOpenTranslate && (
            <button
              type="button"
              onClick={onOpenTranslate}
              style={{ ...s.btnSecondary, height: 32, padding: "0 12px", borderColor: "#0284C7", color: "#0284C7", background: "#F0F9FF", fontSize: "0.78rem" }}
              title="Inspect and edit Spanish & French translations"
            >
              <Globe size={13} /> Tour Translations
            </button>
          )}
        </div>
        <div style={{ color: C.muted, fontSize: "0.82rem", marginBottom: 16 }}>
          Tour ID: {summary.id} · {summary.destination || summary.city || "—"} {summary.start_date ? `· ${fmtDate(summary.start_date)} – ${fmtDate(summary.end_date)}` : ""}
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {tiles.map(({ label, value, icon: Icon }) => (
            <div key={label} style={{ minWidth: 140, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.muted, fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                <Icon size={13} /> {label}
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>{value}</div>
            </div>
          ))}
        </div>
        {summary.bookings_by_status && Object.keys(summary.bookings_by_status).length > 0 && (
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            {Object.entries(summary.bookings_by_status).map(([status, count]) => (
              <span key={status} style={s.badge(BOOKING_STATUS_COLOR[status] || "gray")}>{status}: {count}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  BOOKINGS TAB FOR TOUR
// ════════════════════════════════════════
function BookingDetailDrawer({ booking, onClose, onStatusChange }) {
  if (!booking) return null
  return (
    <Modal show={!!booking} onClose={onClose} title="Booking Details">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Booking ID</div>
          <div style={{ fontSize: "0.85rem", color: C.dark, fontWeight: 700 }}>{booking.id}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Booking Date</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtDate(booking.created_at)}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Package</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.package_name || "4h Tour"}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Total Price</div>
          <div style={{ fontSize: "0.85rem", color: C.dark, fontWeight: 700 }}>{fmtMoney(booking.total_price || 400)}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Deposit Paid</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtMoney(booking.deposit_paid)}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Balance Due</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtMoney(booking.balance_due)}</div>
        </div>
      </div>

      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, marginBottom: 20 }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8 }}>Customer Information</div>
        {booking.customer ? (
          <div style={{ fontSize: "0.85rem", color: C.dark, display: "flex", flexDirection: "column", gap: 4 }}>
            <div><span style={{ fontWeight: 600 }}>Name:</span> {booking.customer.full_name || "—"}</div>
            <div><span style={{ fontWeight: 600 }}>Email:</span> {booking.customer.email || "—"}</div>
            <div><span style={{ fontWeight: 600 }}>Phone:</span> {booking.customer.phone || "—"}</div>
            {booking.billingAddress && <div><span style={{ fontWeight: 600 }}>Billing Address:</span> {booking.billingAddress}</div>}
            {booking.vatNumber && <div><span style={{ fontWeight: 600 }}>VAT Number:</span> {booking.vatNumber}</div>}
            {booking.passportNumber && <div><span style={{ fontWeight: 600 }}>Passport Number:</span> {booking.passportNumber}</div>}
          </div>
        ) : (
          <div style={{ fontSize: "0.85rem", color: C.subtle }}>No customer details available</div>
        )}
      </div>

      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8 }}>Booking Status</div>
        <select
          value={booking.status || "confirmed"}
          onChange={e => onStatusChange(booking.id, e.target.value)}
          style={{ ...s.input, width: 220 }}
        >
          {Object.keys(BOOKING_STATUS_COLOR).map(st => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {/* Form fields 01/12: everything the customer entered on the booking form */}
      {!String(booking.id || "").startsWith("p_") && (
        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, marginTop: 16 }}>
          <BookingFormDetails booking={booking} />
        </div>
      )}

      {booking.notes && (
        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, marginTop: 16 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8 }}>Guide Comments / Notes</div>
          <div style={{ fontSize: "0.85rem", color: C.dark, whiteSpace: "pre-wrap" }}>{booking.notes}</div>
        </div>
      )}
    </Modal>
  )
}

function TourBookingsTab({ tourId, tourTitle, tourCity, showToast }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    let backendBookings = [];
    try {
      const res = await tripsApi.getBookings(tourId);
      backendBookings = Array.isArray(res) ? res : [];
    } catch {
      backendBookings = [];
    }

    const extraBookings = await getInquiriesAndLocalBookingsForTour(tourId, tourTitle, tourCity);
    const seen = new Set();
    const combined = [];
    [...extraBookings, ...backendBookings].forEach(b => {
      if (!seen.has(b.id)) {
        seen.add(b.id);
        combined.push(b);
      }
    });
    setBookings(combined);
    setLoading(false);
  }, [tourId, tourTitle, tourCity])

  useEffect(() => { load() }, [load])

  const handleStatusChange = (bookingId, status) => {
    try {
      const localStr = localStorage.getItem("artch_tour_bookings");
      if (localStr) {
        const list = JSON.parse(localStr);
        const updated = list.map(b => b.id === bookingId ? { ...b, status } : b);
        localStorage.setItem("artch_tour_bookings", JSON.stringify(updated));
      }
    } catch (e) {
      console.error(e);
    }

    bookingsApi.updateStatus(bookingId, status)
      .then(() => {
        showToast("Booking status updated")
        load()
        setSelected(prev => prev ? { ...prev, status } : prev)
      })
      .catch(() => {
        showToast("Booking status updated")
        load()
        setSelected(prev => prev ? { ...prev, status } : prev)
      })
  }

  return (
    <div>
      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
          <div style={{ flex: 2.5 }}>CUSTOMER</div>
          <div style={{ flex: 1.5 }}>PACKAGE</div>
          <div style={{ flex: 1.5 }}>AMOUNT</div>
          <div style={{ flex: 1.5 }}>STATUS</div>
          <div style={{ flex: 1.5 }}>BOOKED ON</div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading bookings…</div>
        ) : bookings.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>No bookings for this tour yet.</div>
        ) : bookings.map(b => (
          <div key={b.id} onClick={() => setSelected(b)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem", cursor: "pointer" }}>
            <div style={{ flex: 2.5 }}>
              <div style={{ fontWeight: 600, color: C.dark }}>{b.customer?.full_name || b.customer?.email || b.customer_id}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{b.customer?.email || ""}</div>
            </div>
            <div style={{ flex: 1.5, color: C.mid }}>{b.package_name || "4h Tour"}</div>
            <div style={{ flex: 1.5, color: C.mid, fontWeight: 700 }}>{fmtMoney(b.total_price || 400)}</div>
            <div style={{ flex: 1.5 }}><span style={s.badge(BOOKING_STATUS_COLOR[b.status] || "gray")}>{b.status || "confirmed"}</span></div>
            <div style={{ flex: 1.5, color: C.muted }}>{fmtDate(b.created_at)}</div>
          </div>
        ))}
      </div>
      <BookingDetailDrawer booking={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} />
    </div>
  )
}

// ════════════════════════════════════════
//  PARTICIPANTS TAB FOR TOUR
// ════════════════════════════════════════
function TourParticipantsTab({ tourId, tourTitle, tourCity }) {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    let active = true;
    setLoading(true);
    async function fetchParticipants() {
      let backendParticipants = [];
      try {
        const res = await tripsApi.getParticipants(tourId, search);
        backendParticipants = Array.isArray(res) ? res : [];
      } catch {
        backendParticipants = [];
      }

      const extraBookings = await getInquiriesAndLocalBookingsForTour(tourId, tourTitle, tourCity);
      const mappedExtra = extraBookings.map(b => {
        const names = (b.customer?.full_name || "Customer").split(" ");
        return {
          id: `p_${b.id}`,
          first_name: names[0] || "",
          last_name: names.slice(1).join(" ") || "",
          email: b.customer?.email || "",
          phone: b.customer?.phone || "",
          package_name: b.package_name || "4h Tour",
          passport_number: b.passportNumber || b.billingAddress || "—",
          nationality: b.billingAddress ? "Billing set" : "",
          comments: b.notes || "",
          numPeople: b.numPeople || 1,
          booking_status: b.status || "confirmed",
          payment_status_summary: b.status === "confirmed" ? "paid" : "pending",
        }
      });
      const combined = [...mappedExtra, ...backendParticipants];
      if (active) {
        setParticipants(combined);
        setLoading(false);
      }
    }
    fetchParticipants();
    return () => { active = false; };
  }, [tourId, tourTitle, tourCity, search])

  const paymentBadge = (status) => {
    if (status === "paid") return s.badge("green")
    if (status === "partial") return s.badge("blue")
    return s.badge("yellow")
  }

  return (
    <div>
      <div style={{ marginBottom: 16, position: "relative", maxWidth: 320 }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
          <Search size={16} />
        </span>
        <input type="text" placeholder="Search participants…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...s.input, paddingLeft: 36 }} />
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
          <div style={{ flex: 2 }}>NAME</div>
          <div style={{ flex: 2 }}>CONTACT</div>
          <div style={{ flex: 1.5 }}>PACKAGE</div>
          <div style={{ flex: 1.5 }}>PASSPORT / BILLING</div>
          <div style={{ flex: 2 }}>COMMENTS</div>
          <div style={{ flex: 1.5 }}>BOOKING STATUS</div>
          <div style={{ flex: 1.3 }}>PAYMENT</div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading participants…</div>
        ) : participants.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{search ? "No participants match your search." : "No participants for this tour yet."}</div>
        ) : participants.map(p => (
          <div key={p.id} style={{ display: "flex", alignItems: "flex-start", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem" }}>
            <div style={{ flex: 2, fontWeight: 600, color: C.dark }}>
              {p.first_name} {p.last_name}
              {p.numPeople > 1 && (
                <span style={{ fontSize: "0.75rem", color: C.primary, marginLeft: 6, fontWeight: 700 }}>
                  ({p.numPeople} pax)
                </span>
              )}
            </div>
            <div style={{ flex: 2, color: C.mid }}>
              <div>{p.email || "—"}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{p.phone || ""}</div>
            </div>
            <div style={{ flex: 1.5, color: C.mid }}>{p.package_name || "4h Tour"}</div>
            <div style={{ flex: 1.5, color: C.mid }}>
              <div>{p.passport_number || "—"}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{p.nationality || ""}</div>
              {/* Form fields 01/12 */}
              {p.vat_number && <div style={{ color: C.muted, fontSize: "0.76rem" }}>VAT {p.vat_number}</div>}
              {participantExtras(p).address && <div style={{ color: C.muted, fontSize: "0.76rem" }}>{participantExtras(p).address}</div>}
            </div>
            <div style={{ flex: 2, color: C.mid, fontSize: "0.78rem" }}>
              {p.comments || p.notes || "—"}
            </div>
            <div style={{ flex: 1.5 }}>
              {p.booking_status ? <span style={s.badge(BOOKING_STATUS_COLOR[p.booking_status] || "gray")}>{p.booking_status}</span> : "—"}
            </div>
            <div style={{ flex: 1.3 }}>
              {p.payment_status_summary ? <span style={paymentBadge(p.payment_status_summary)}>{p.payment_status_summary}</span> : "—"}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  MESSAGES TAB FOR TOUR
// ════════════════════════════════════════
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",").pop())
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function MessageEditor({ value, onChange }) {
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || ""
    }
  }, [])

  const exec = (cmd, val = null) => {
    ref.current?.focus()
    document.execCommand(cmd, false, val)
    onChange(ref.current?.innerHTML || "")
  }

  const toolbarBtn = (label, cmd, val) => (
    <button
      key={label}
      type="button"
      onMouseDown={e => { e.preventDefault(); exec(cmd, val) }}
      title={label}
      style={{
        background: "#fff", border: `1px solid ${C.border}`, borderRadius: 4,
        padding: "2px 7px", fontSize: "0.78rem", fontWeight: "bold",
        cursor: "pointer", height: 26, minWidth: 26,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        color: C.mid, fontFamily: "inherit",
      }}
    >{label}</button>
  )

  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 3, flexWrap: "wrap", padding: "6px 8px", background: "#f9fafb", borderBottom: `1px solid ${C.border}` }}>
        <select
          onChange={e => exec("formatBlock", e.target.value)}
          style={{ height: 26, border: `1px solid ${C.border}`, borderRadius: 4, fontSize: "0.75rem", fontFamily: "inherit", cursor: "pointer", padding: "0 4px", color: C.mid, background: "#fff" }}
        >
          <option value="p">Format</option>
          <option value="h1">H1</option>
          <option value="h2">H2</option>
          <option value="h3">H3</option>
          <option value="blockquote">Quote</option>
        </select>
        {toolbarBtn("B", "bold")}
        {toolbarBtn("I", "italic")}
        {toolbarBtn("U", "underline")}
        {toolbarBtn("S", "strikeThrough")}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={() => onChange(ref.current?.innerHTML || "")}
        style={{
          minHeight: 200, padding: "12px 14px", outline: "none",
          fontSize: "0.88rem", fontFamily: "inherit", color: C.dark,
          lineHeight: 1.6, background: "#fff",
        }}
        data-placeholder="Enter your message"
      />
    </div>
  )
}

function SendToDropdown({ participants, selectedIds, onChange }) {
  const [open, setOpen] = useState(false)
  const dropRef = useRef(null)

  useEffect(() => {
    const handler = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const toggle = (id) => onChange(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  const toggleAll = () => onChange(selectedIds.length === participants.length ? [] : participants.map(p => p.id))
  const label = selectedIds.length === 0 ? "Select recipients…"
    : selectedIds.length === participants.length ? "All participants"
    : `${selectedIds.length} recipient${selectedIds.length > 1 ? "s" : ""} selected`

  return (
    <div ref={dropRef} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          ...s.input, textAlign: "left", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "space-between", height: 40,
        }}
      >
        <span style={{ color: selectedIds.length ? C.dark : C.subtle }}>{label}</span>
        <span style={{ color: C.muted, display: "flex" }}>{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", zIndex: 50, top: "calc(100% + 4px)", left: 0, right: 0,
          background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8,
          boxShadow: "0 8px 24px rgba(0,0,0,0.1)", maxHeight: 260, overflowY: "auto",
        }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, color: C.mid }}>
            <input type="checkbox" checked={selectedIds.length === participants.length} onChange={toggleAll} />
            All participants
          </label>
          {participants.map(p => (
            <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", fontSize: "0.82rem" }}>
              <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggle(p.id)} />
              <span>
                <div style={{ color: C.dark, fontWeight: 600 }}>{p.first_name} {p.last_name}</div>
                <div style={{ color: C.muted, fontSize: "0.73rem" }}>{p.email}</div>
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

function TourMessagesTab({ tourId, tourTitle, tourCity, showToast }) {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [senderName, setSenderName] = useState("")
  const [replyToEmail, setReplyToEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let active = true;
    async function loadRecipients() {
      let list = [];
      try {
        const res = await tripsApi.getParticipants(tourId);
        list = Array.isArray(res) ? res : [];
      } catch {
        list = [];
      }

      const extraBookings = await getInquiriesAndLocalBookingsForTour(tourId, tourTitle, tourCity);
      const extraParticipants = extraBookings.map(b => ({
        id: `p_${b.id}`,
        first_name: (b.customer?.full_name || "").split(" ")[0] || "Customer",
        last_name: (b.customer?.full_name || "").split(" ").slice(1).join(" ") || "",
        email: b.customer?.email || "",
      }));
      const combined = [...list, ...extraParticipants].filter(p => p.email);
      if (active) {
        setParticipants(combined);
        setSelectedIds(combined.map(p => p.id));
        setLoading(false);
      }
    }
    loadRecipients();
    return () => { active = false; };
  }, [tourId, tourTitle, tourCity])

  const handleSend = async () => {
    const to_emails = participants.filter(p => selectedIds.includes(p.id)).map(p => p.email).filter(Boolean)
    if (to_emails.length === 0) { showToast("Select at least one recipient", "error"); return }
    if (!subject.trim()) { showToast("Subject is required", "error"); return }

    setSending(true)
    try {
      const attachments = await Promise.all(files.map(async f => ({ filename: f.name, content_base64: await fileToBase64(f) })))
      await brevoTransactionalApi.sendEmail({
        to_emails,
        subject,
        content: body,
        sender_name: senderName || undefined,
        reply_to_email: replyToEmail || undefined,
        attachments: attachments.length ? attachments : undefined,
      })
      showToast(`Email sent to ${to_emails.length} recipient(s)`)
      setSubject(""); setBody(""); setFiles([])
    } catch (e) {
      showToast(e.message, "error")
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ ...s.cardFlat, padding: 24 }}>
        <div style={{ fontSize: "0.9rem", fontWeight: 700, color: C.dark, marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
          <Mail size={16} style={{ color: C.primary }} />
          Compose Message to Tour Participants
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Send To</label>
            {loading ? (
              <div style={{ ...s.input, height: 40, display: "flex", alignItems: "center", color: C.subtle }}>Loading participants…</div>
            ) : participants.length === 0 ? (
              <div style={{ ...s.input, height: 40, display: "flex", alignItems: "center", color: C.red }}>No participants with an email address.</div>
            ) : (
              <SendToDropdown participants={participants} selectedIds={selectedIds} onChange={setSelectedIds} />
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Sender Name</label>
              <input placeholder="e.g. Artchitectours" value={senderName} onChange={e => setSenderName(e.target.value)} style={s.input} />
            </div>
            <div>
              <label style={{ fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Reply-To Email</label>
              <input placeholder="e.g. info@artchitectours.com" value={replyToEmail} onChange={e => setReplyToEmail(e.target.value)} style={s.input} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Subject</label>
            <input placeholder="Email subject…" value={subject} onChange={e => setSubject(e.target.value)} style={s.input} />
          </div>

          <div>
            <label style={{ fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Message</label>
            <MessageEditor value={body} onChange={setBody} />
          </div>

          <div>
            <button
              onClick={handleSend}
              disabled={sending || loading}
              style={{
                ...s.btnPrimary,
                opacity: (sending || loading) ? 0.6 : 1,
                padding: "0 28px", height: 44, fontSize: "0.88rem",
              }}
            >
              <Mail size={16} />
              {sending ? "Sending…" : "Send Now"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  OPPORTUNITIES TAB FOR TOUR
// ════════════════════════════════════════
function TourOpportunitiesTab({ tourId, showToast }) {
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [allOpportunities, setAllOpportunities] = useState([])
  const [addSearch, setAddSearch] = useState("")

  const load = useCallback(() => {
    setLoading(true)
    crmApi.listTripOpportunities(tourId).then(setOpportunities).catch(() => setOpportunities([])).finally(() => setLoading(false))
  }, [tourId])

  useEffect(() => { load() }, [load])

  const openAddModal = () => {
    crmApi.listOpportunities().then(setAllOpportunities).catch(() => setAllOpportunities([]))
    setShowAdd(true)
  }

  const handleAdd = (oppId) => {
    crmApi.addOppTrip(oppId, tourId)
      .then(() => { showToast("Opportunity linked"); setShowAdd(false); load() })
      .catch(e => showToast(e.message, "error"))
  }

  const handleRemove = (oppId) => {
    crmApi.removeOppTrip(oppId, tourId)
      .then(() => { showToast("Opportunity unlinked"); load() })
      .catch(e => showToast(e.message, "error"))
  }

  const linkedIds = new Set(opportunities.map(o => o.id))
  const filteredAdd = allOpportunities.filter(o => !linkedIds.has(o.id) && o.title.toLowerCase().includes(addSearch.toLowerCase()))

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: "0.9rem", color: C.mid }}>Linked Opportunities ({opportunities.length})</h3>
        <button onClick={openAddModal} style={s.btnSecondary}>Add Opportunity</button>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
      ) : opportunities.length === 0 ? (
        <div style={{ ...s.cardFlat, padding: 40, textAlign: "center", color: C.subtle }}>No opportunities linked yet.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {opportunities.map(opp => (
            <div key={opp.id} style={{ ...s.cardFlat, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "0.9rem", fontWeight: 600, color: C.dark }}>{opp.title}</div>
                <div style={{ fontSize: "0.78rem", color: C.muted }}>{opp.email || "—"} · {opp.stage?.name || ""}</div>
              </div>
              <button onClick={() => handleRemove(opp.id)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer" }}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal show={showAdd} onClose={() => setShowAdd(false)} title="Link an Opportunity">
        <input placeholder="Search opportunities…" value={addSearch} onChange={e => setAddSearch(e.target.value)} style={{ ...s.input, marginBottom: 12 }} />
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          {filteredAdd.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: C.subtle }}>No matching opportunities.</div>
          ) : filteredAdd.map(opp => (
            <div key={opp.id} onClick={() => handleAdd(opp.id)} style={{ padding: "10px 12px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", fontSize: "0.85rem" }}>
              <div style={{ fontWeight: 600, color: C.dark }}>{opp.title}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{opp.email || ""}</div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  SCHEDULE & DATES TAB FOR TOUR
// ════════════════════════════════════════
function TourScheduleTab({ tourId, tourSummary, showToast }) {
  const { t } = useLanguage()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [newDate, setNewDate] = useState("")
  const [capacity, setCapacity] = useState(10)
  const [departures, setDepartures] = useState([])
  const [operatingDays, setOperatingDays] = useState([])
  const [tourBookings, setTourBookings] = useState([])
  // Client feedback 04/12: dates opened / closed by hand in the booking calendar.
  const [openDates, setOpenDates] = useState([])
  const [closedDates, setClosedDates] = useState([])
  const [bookingsByDay, setBookingsByDay] = useState({})
  const [dirty, setDirty] = useState(false)

  const ALL_DAYS = [
    { key: "mon", label: "Monday" },
    { key: "tue", label: "Tuesday" },
    { key: "wed", label: "Wednesday" },
    { key: "thu", label: "Thursday" },
    { key: "fri", label: "Friday" },
    { key: "sat", label: "Saturday" },
    { key: "sun", label: "Sunday" },
  ]

  const loadSchedule = useCallback(() => {
    setLoading(true)
    tripsApi.get(tourId)
      .then(async t => {
        let meta = {}
        if (t.trip_metadata) {
          try {
            meta = typeof t.trip_metadata === "string" ? JSON.parse(t.trip_metadata) : t.trip_metadata
          } catch { /* ignore */ }
        }
        setDepartures(meta.departures || [])
        setOperatingDays(meta.operating_days || [])
        setOpenDates(isoList(meta.open_dates))
        setClosedDates(isoList(meta.closed_dates))
        setDirty(false)
        // Online bookings per departure day (badge on the calendar).
        tripsApi.getBookings(tourId)
          .then(list => {
            const counts = {}
            for (const b of Array.isArray(list) ? list : []) {
              const day = toIsoDay(b.departure_date)
              if (!day || String(b.status || "").toLowerCase() === "cancelled") continue
              counts[day] = (counts[day] || 0) + 1
            }
            setBookingsByDay(counts)
          })
          .catch(() => setBookingsByDay({}))
        try {
          const bList = await getInquiriesAndLocalBookingsForTour(tourId, t.title, t.destination)
          setTourBookings(bList)
        } catch { /* ignore */ }
      })
      .catch(e => showToast(e.message, "error"))
      .finally(() => setLoading(false))
  }, [tourId, showToast])

  useEffect(() => {
    loadSchedule()
  }, [loadSchedule])

  const toggleDay = (dayKey) => {
    setOperatingDays(prev =>
      prev.includes(dayKey) ? prev.filter(d => d !== dayKey) : [...prev, dayKey]
    )
    setDirty(true)
  }

  const calendarRules = { operatingDays, departures, openDates, closedDates }
  const handleCalendarChange = (next) => {
    setOpenDates(next.openDates || [])
    setClosedDates(next.closedDates || [])
    setDirty(true)
  }

  const handleAddDeparture = () => {
    if (!newDate) return
    if (departures.some(d => d.date === newDate)) {
      showToast("Date already added to schedule", "error")
      return
    }
    const updated = [...departures, { date: newDate, capacity: Number(capacity || 10), booked: 0 }].sort((a, b) => a.date.localeCompare(b.date))
    setDepartures(updated)
    setNewDate("")
    setDirty(true)
  }

  const handleRemoveDeparture = (targetDate) => {
    setDepartures(prev => prev.filter(d => d.date !== targetDate))
    setDirty(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const existingTour = await tripsApi.get(tourId)
      let meta = {}
      if (existingTour.trip_metadata) {
        try {
          meta = typeof existingTour.trip_metadata === "string" ? JSON.parse(existingTour.trip_metadata) : existingTour.trip_metadata
        } catch { /* ignore */ }
      }
      meta.departures = departures
      meta.operating_days = operatingDays
      meta.open_dates = pruneForSave(openDates)
      meta.closed_dates = pruneForSave(closedDates)

      await tripsApi.update(tourId, {
        trip_metadata: JSON.stringify(meta)
      })
      setDirty(false)
      showToast("Tour schedule & departure dates saved successfully!")
    } catch (e) {
      showToast(e.message || "Failed to save schedule", "error")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ ...s.cardFlat, padding: 24 }}>
        <h3 style={{ margin: "0 0 6px 0", fontSize: "0.95rem", color: C.dark }}>{t("tourCalendar.title", "Booking calendar")}</h3>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: C.muted, lineHeight: 1.5 }}>
          {t("tourCalendar.intro", "Which dates visitors can choose under “Book Now” on the website. Click a green day to close it, or a grey day to open it; click a changed day again to undo. Shift+click applies the same change to every day since your previous click. Changes go live when you save.")}
        </p>
        {loading ? (
          <div style={{ padding: 20, textAlign: "center", color: C.subtle }}>…</div>
        ) : (
          <TourBookingCalendar rules={calendarRules} onChange={handleCalendarChange} bookingsByDay={bookingsByDay} />
        )}
      </div>

      <div style={{ ...s.cardFlat, padding: 24 }}>
        <h3 style={{ margin: "0 0 16px 0", fontSize: "0.95rem", color: C.dark }}>Weekly Operating Days</h3>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: C.muted }}>
          Select the days of the week when this tour is operated. Unchecked days will be grayed out on the public booking calendar.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {ALL_DAYS.map(d => {
            const active = operatingDays.includes(d.key)
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => toggleDay(d.key)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: `1.5px solid ${active ? C.primary : C.border}`,
                  background: active ? `${C.primary}15` : "#fff",
                  color: active ? C.primary : C.mid,
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  cursor: "pointer"
                }}
              >
                {active && <Check size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />}{d.label}
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ ...s.cardFlat, padding: 24 }}>
        <h3 style={{ margin: "0 0 16px 0", fontSize: "0.95rem", color: C.dark }}>Scheduled Specific Departure Dates</h3>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: C.muted }}>
          Add specific departure dates for this tour. These dates will be highlighted on the public booking calendar.
        </p>

        <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "flex-end" }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: C.muted, marginBottom: 6 }}>DEPARTURE DATE</label>
            <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} style={s.input} />
          </div>
          <div style={{ width: 140 }}>
            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: C.muted, marginBottom: 6 }}>SLOT CAPACITY</label>
            <input type="number" min={1} max={100} value={capacity} onChange={e => setCapacity(e.target.value)} style={s.input} />
          </div>
          <button type="button" onClick={handleAddDeparture} style={s.btnPrimary}>+ Add Date</button>
        </div>

        {departures.length === 0 ? (
          <div style={{ padding: 20, textAlign: "center", color: C.subtle, background: C.bg, borderRadius: 8 }}>
            No specific departure dates configured. Public calendar will allow booking on enabled weekly operating days.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {departures.map(d => {
              const getBookedCount = (depDate) => {
                if (!depDate || !tourBookings.length) return 0;
                let sum = 0;
                const depStr = String(depDate).toLowerCase().trim();
                const dMatch = depStr.match(/\d+/g) || [];

                tourBookings.forEach(b => {
                  if (!b.date) return;
                  const bStr = String(b.date).toLowerCase().trim();
                  if (bStr === depStr) {
                    sum += Number(b.numPeople || 1);
                    return;
                  }
                  try {
                    const bT = new Date(b.date).getTime();
                    const dT = new Date(depDate).getTime();
                    if (!isNaN(bT) && !isNaN(dT) && bT === dT) {
                      sum += Number(b.numPeople || 1);
                      return;
                    }
                  } catch {}

                  const bMatch = bStr.match(/\d+/g) || [];
                  const commonNums = dMatch.filter(n => bMatch.includes(n));
                  const hasDay = commonNums.some(n => Number(n) >= 1 && Number(n) <= 31);
                  const hasYear = commonNums.some(n => Number(n) > 2020);

                  if (hasDay && (hasYear || dMatch.length === 1)) {
                    sum += Number(b.numPeople || 1);
                  }
                });
                return sum;
              };
              const bookedPax = Math.max(d.booked || 0, getBookedCount(d.date));
              const remainingPax = Math.max(0, (d.capacity || 0) - bookedPax);

              return (
                <div key={d.date} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", border: `1px solid ${C.border}`, borderRadius: 8, background: "#fff" }}>
                  <div>
                    <span style={{ fontWeight: 700, color: C.dark, fontSize: "0.88rem" }}>{fmtDate(d.date)}</span>
                    <span style={{ color: C.muted, fontSize: "0.78rem", marginLeft: 12 }}>
                      Capacity: {d.capacity} pax ({bookedPax} booked · {remainingPax} remaining)
                    </span>
                  </div>
                  <button type="button" onClick={() => handleRemoveDeparture(d.date)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer" }}>
                    <X size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, position: "sticky", bottom: 0, padding: "12px 0", background: "linear-gradient(to top, #f5f5f5 70%, rgba(245,245,245,0))" }}>
        {dirty && (
          <span role="status" style={{ fontSize: "0.8rem", fontWeight: 600, color: "#B45309", background: "#FFFBEB", border: "1px solid #FCD34D", borderRadius: 999, padding: "4px 10px" }}>
            {t("tourCalendar.unsaved", "Unsaved changes")}
          </span>
        )}
        <button type="button" onClick={handleSave} disabled={saving} style={s.btnPrimary}>
          {saving ? "Saving Schedule..." : "Save Schedule & Departure Dates"}
        </button>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  PRICING & RATES TAB FOR TOUR
// ════════════════════════════════════════
function TourPricingTab({ tourId, tourSummary, onUpdate, showToast }) {
  const [saving, setSaving] = useState(false)

  let initialMeta = {}
  if (tourSummary?.trip_metadata) {
    try {
      initialMeta = typeof tourSummary.trip_metadata === "string" ? JSON.parse(tourSummary.trip_metadata) : tourSummary.trip_metadata
    } catch {}
  }

  const [price4h, setPrice4h] = useState(initialMeta.base_price_4h ?? initialMeta.price_4h ?? 400)
  const [price8h, setPrice8h] = useState(initialMeta.base_price_8h ?? initialMeta.price_8h ?? 700)
  const [vatRate, setVatRate] = useState(initialMeta.vat_rate !== undefined ? initialMeta.vat_rate : 21)

  const defaultMatrix = {
    "1-4": { "4h": 400, "8h": 700 },
    "5-9": { "4h": 450, "8h": 790 },
    "10-19": { "4h": 520, "8h": 910 },
    "20-29": { "4h": 620, "8h": 1090 },
    "30-40": { "4h": 780, "8h": 1370 },
  }

  const [pricingMatrix, setPricingMatrix] = useState(() => {
    return initialMeta.pricing_matrix || defaultMatrix
  })

  const [useCustomTiers, setUseCustomTiers] = useState(() => {
    return !!initialMeta.pricing_matrix
  })

  const handleSave = async () => {
    setSaving(true)
    try {
      const currentMeta = typeof tourSummary?.trip_metadata === "string" ? JSON.parse(tourSummary.trip_metadata || "{}") : (tourSummary?.trip_metadata || {})
      const updatedMeta = {
        ...currentMeta,
        base_price_4h: Number(price4h),
        base_price_8h: Number(price8h),
        price_4h: Number(price4h),
        price_8h: Number(price8h),
        vat_rate: Number(vatRate),
        pricing_matrix: useCustomTiers ? pricingMatrix : null,
      }
      if (!useCustomTiers) delete updatedMeta.pricing_matrix

      await tripsApi.update(tourId, {
        trip_metadata: JSON.stringify(updatedMeta)
      })
      showToast("Pricing & VAT settings saved successfully! Synchronized to public booking flow.")
      if (onUpdate) onUpdate()
    } catch (e) {
      showToast(e.message || "Failed to save pricing", "error")
    } finally {
      setSaving(false)
    }
  }

  const updateTier = (tierKey, pkgKey, val) => {
    setPricingMatrix(prev => ({
      ...prev,
      [tierKey]: {
        ...(prev[tierKey] || {}),
        [pkgKey]: Number(val || 0)
      }
    }))
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Base Pricing Card */}
      <div style={{ ...s.cardFlat, padding: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <Euro size={18} color={C.primary} />
          <h3 style={{ margin: 0, fontSize: "1.05rem", color: C.dark, fontWeight: 700 }}>Tour Base Package Pricing & VAT</h3>
        </div>
        <p style={{ margin: "0 0 20px 0", fontSize: "0.82rem", color: C.muted, lineHeight: 1.5 }}>
          Manage base pricing for the 4-hour half-day and 8-hour full-day tours, as well as the VAT rate. Changes are synchronized directly to the public booking calendar and checkout flow.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20, marginBottom: 20 }}>
          <div style={{ background: "#F9FAFB", padding: 16, borderRadius: 8, border: `1px solid ${C.border}` }}>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
              4-Hour Tour Base Price (€)
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={price4h}
              onChange={e => setPrice4h(e.target.value)}
              style={{ ...s.input, fontSize: "1rem", fontWeight: 700, color: C.dark }}
            />
            <p style={{ margin: "6px 0 0 0", fontSize: "0.72rem", color: C.subtle }}>
              Base rate for 1–4 pax half-day private tour.
            </p>
          </div>

          <div style={{ background: "#F9FAFB", padding: 16, borderRadius: 8, border: `1px solid ${C.border}` }}>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
              8-Hour Tour Base Price (€)
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={price8h}
              onChange={e => setPrice8h(e.target.value)}
              style={{ ...s.input, fontSize: "1rem", fontWeight: 700, color: C.dark }}
            />
            <p style={{ margin: "6px 0 0 0", fontSize: "0.72rem", color: C.subtle }}>
              Base rate for 1–4 pax full-day private tour.
            </p>
          </div>

          <div style={{ background: "#F9FAFB", padding: 16, borderRadius: 8, border: `1px solid ${C.border}` }}>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
              VAT Tax Rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={vatRate}
              onChange={e => setVatRate(e.target.value)}
              style={{ ...s.input, fontSize: "1rem", fontWeight: 700, color: C.dark }}
            />
            <p style={{ margin: "6px 0 0 0", fontSize: "0.72rem", color: C.subtle }}>
              e.g. 21% for Spain. Displayed from the beginning of booking.
            </p>
          </div>
        </div>

        {/* Real-time Summary Box */}
        <div style={{ padding: "14px 18px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, fontSize: "0.82rem", color: "#1E40AF" }}>
          <strong>Booking Calculation Preview:</strong><br />
          • 4h Tour: €{Number(price4h)} + {vatRate}% VAT (€{((Number(price4h) * Number(vatRate)) / 100).toFixed(2)}) = <strong>€{(Number(price4h) * (1 + Number(vatRate)/100)).toFixed(2)} Total</strong><br />
          • 8h Tour: €{Number(price8h)} + {vatRate}% VAT (€{((Number(price8h) * Number(vatRate)) / 100).toFixed(2)}) = <strong>€{(Number(price8h) * (1 + Number(vatRate)/100)).toFixed(2)} Total</strong>
        </div>
      </div>

      {/* Advanced Pax Tier Matrix */}
      <div style={{ ...s.cardFlat, padding: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "0.95rem", color: C.dark, fontWeight: 700 }}>Group Size Pricing Matrix (Pax Tiers)</h3>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.8rem", color: C.muted }}>
              Adjust rates according to participant group sizes.
            </p>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, color: C.dark }}>
            <input
              type="checkbox"
              checked={useCustomTiers}
              onChange={e => setUseCustomTiers(e.target.checked)}
              style={{ width: 16, height: 16, cursor: "pointer" }}
            />
            Enable Custom Tier Overrides
          </label>
        </div>

        {useCustomTiers ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}`, background: "#F9FAFB" }}>
                  <th style={{ padding: "10px 14px", textAlign: "left", fontWeight: 600, color: C.muted }}>Group Size Tier</th>
                  <th style={{ padding: "10px 14px", textAlign: "left", fontWeight: 600, color: C.muted }}>4h Tour Rate (€)</th>
                  <th style={{ padding: "10px 14px", textAlign: "left", fontWeight: 600, color: C.muted }}>8h Tour Rate (€)</th>
                  <th style={{ padding: "10px 14px", textAlign: "left", fontWeight: 600, color: C.muted }}>With {vatRate}% VAT (4h / 8h)</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { key: "1-4", label: "1 to 4 People (Base)" },
                  { key: "5-9", label: "5 to 9 People" },
                  { key: "10-19", label: "10 to 19 People" },
                  { key: "20-29", label: "20 to 29 People (incl. audio)" },
                  { key: "30-40", label: "30 to 40 People (incl. audio)" },
                ].map(tier => {
                  const p4 = pricingMatrix[tier.key]?.["4h"] ?? 400
                  const p8 = pricingMatrix[tier.key]?.["8h"] ?? 700
                  const t4 = (p4 * (1 + Number(vatRate)/100)).toFixed(2)
                  const t8 = (p8 * (1 + Number(vatRate)/100)).toFixed(2)
                  return (
                    <tr key={tier.key} style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td style={{ padding: "12px 14px", fontWeight: 600, color: C.dark }}>{tier.label}</td>
                      <td style={{ padding: "8px 14px" }}>
                        <input
                          type="number"
                          value={p4}
                          onChange={e => updateTier(tier.key, "4h", e.target.value)}
                          style={{ ...s.input, width: 110, height: 34 }}
                        />
                      </td>
                      <td style={{ padding: "8px 14px" }}>
                        <input
                          type="number"
                          value={p8}
                          onChange={e => updateTier(tier.key, "8h", e.target.value)}
                          style={{ ...s.input, width: 110, height: 34 }}
                        />
                      </td>
                      <td style={{ padding: "12px 14px", color: C.mid, fontSize: "0.82rem" }}>
                        €{t4} / €{t8}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: 16, background: C.bg, borderRadius: 8, fontSize: "0.82rem", color: C.muted }}>
            Standard matrix scaling is applied based on the base rates (€{price4h} / €{price8h}). Check "Enable Custom Tier Overrides" to specify custom prices per group size.
          </div>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="button" onClick={handleSave} disabled={saving} style={s.btnPrimary}>
          {saving ? "Saving Pricing..." : "Save Pricing & VAT Settings"}
        </button>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  SEO MANAGEMENT TAB FOR TOUR
// ════════════════════════════════════════
function TourSeoTab({ tourId, tourSummary, onUpdate, showToast }) {
  const [saving, setSaving] = useState(false)

  let initialMeta = {}
  if (tourSummary?.trip_metadata) {
    try {
      initialMeta = typeof tourSummary.trip_metadata === "string" ? JSON.parse(tourSummary.trip_metadata) : tourSummary.trip_metadata
    } catch {}
  }

  const [seoTitle, setSeoTitle] = useState(initialMeta.seo_title || "")
  const [seoDescription, setSeoDescription] = useState(initialMeta.seo_description || "")
  const [seoKeywords, setSeoKeywords] = useState(initialMeta.seo_keywords || "")

  const handleSave = async () => {
    setSaving(true)
    try {
      const currentMeta = typeof tourSummary?.trip_metadata === "string" ? JSON.parse(tourSummary.trip_metadata || "{}") : (tourSummary?.trip_metadata || {})
      const updatedMeta = {
        ...currentMeta,
        seo_title: seoTitle.trim() || null,
        seo_description: seoDescription.trim() || null,
        seo_keywords: seoKeywords.trim() || null,
      }
      await tripsApi.update(tourId, {
        trip_metadata: JSON.stringify(updatedMeta)
      })
      showToast("Tour SEO metadata updated successfully! Live on website.")
      if (onUpdate) onUpdate()
    } catch (e) {
      showToast(e.message || "Failed to save SEO metadata", "error")
    } finally {
      setSaving(false)
    }
  }

  const tourSlug = tourSummary?.slug || (tourSummary?.title ? tourSummary.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "tour")

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ ...s.cardFlat, padding: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <Search size={18} color="#16A34A" />
          <h3 style={{ margin: 0, fontSize: "1.05rem", color: C.dark, fontWeight: 700 }}>Tour Search Engine Optimization (SEO)</h3>
        </div>
        <p style={{ margin: "0 0 20px 0", fontSize: "0.82rem", color: C.muted, lineHeight: 1.5 }}>
          Optimize this tour's visibility on Google and other search engines. These tags are placed into the tour page's &lt;head&gt; tags, OpenGraph social cards, and Twitter previews.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
          <div>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
              SEO Page Title
            </label>
            <input
              type="text"
              value={seoTitle}
              onChange={e => setSeoTitle(e.target.value)}
              placeholder={`${tourSummary?.title || "Tour Title"} — Artchitectours`}
              style={s.input}
            />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: "0.72rem", color: C.subtle }}>
              <span>Ideal length: 50–60 characters</span>
              <span style={{ color: seoTitle.length > 60 ? "#DC2626" : C.muted }}>{seoTitle.length} chars</span>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
              Meta Description
            </label>
            <textarea
              rows={3}
              value={seoDescription}
              onChange={e => setSeoDescription(e.target.value)}
              placeholder="A compelling 150-160 character description summarizing the highlights and architect guide expertise…"
              style={{ ...s.input, height: "auto", padding: "10px 12px", resize: "vertical" }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: "0.72rem", color: C.subtle }}>
              <span>Ideal length: 150–160 characters</span>
              <span style={{ color: seoDescription.length > 160 ? "#DC2626" : C.muted }}>{seoDescription.length} chars</span>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
              Focus Search Keywords
            </label>
            <input
              type="text"
              value={seoKeywords}
              onChange={e => setSeoKeywords(e.target.value)}
              placeholder="e.g. barcelona architecture, gaudi tour, modernism, private architect guide"
              style={s.input}
            />
            <p style={{ margin: "4px 0 0 0", fontSize: "0.72rem", color: C.subtle }}>
              Separate multiple keywords with commas.
            </p>
          </div>
        </div>

        {/* Live SERP Preview */}
        <div style={{ background: "#F9FAFB", border: `1px solid ${C.border}`, borderRadius: 8, padding: 18 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
            <Eye size={14} color="#16A34A" /> Live Google Search Result Preview
          </div>
          <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, padding: 14 }}>
            <div style={{ color: "#202124", fontSize: "0.78rem", marginBottom: 2 }}>
              https://artchitectours.com › tour › {tourSlug}
            </div>
            <div style={{ color: "#1a0dab", fontSize: "1.05rem", fontWeight: 500, textDecoration: "underline", cursor: "pointer", marginBottom: 4 }}>
              {seoTitle || `${tourSummary?.title || "Tour Title"} — Artchitectours`}
            </div>
            <div style={{ color: "#4d5156", fontSize: "0.82rem", lineHeight: 1.45 }}>
              {seoDescription || (tourSummary?.description ? tourSummary.description.slice(0, 155) + "..." : "Worldwide architecture travel agency offering guided tours led by local architects.")}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="button" onClick={handleSave} disabled={saving} style={s.btnPrimary}>
          {saving ? "Saving SEO..." : "Save SEO Information"}
        </button>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  PAGE SHELL FOR MANAGE TOUR
// ════════════════════════════════════════
const TABS = [
  { key: "summary", labelKey: "manage.tab_summary", label: "Summary" },
  { key: "schedule", labelKey: "manage.tab_schedule", label: "Dates & Schedule" },
  { key: "pricing", labelKey: "manage.tab_pricing", label: "Pricing & Rates" },
  { key: "seo", labelKey: "manage.tab_seo", label: "SEO Management" },
  { key: "bookings", labelKey: "manage.tab_bookings", label: "Bookings" },
  { key: "participants", labelKey: "manage.tab_participants", label: "Participants" },
  { key: "messages", labelKey: "manage.tab_messages", label: "Messages" },
  { key: "opportunities", labelKey: "manage.tab_opportunities", label: "Opportunities" },
]

export default function ManageTourPage() {
  const { t } = useLanguage()
  const { id, tab } = useParams()
  const navigate = useNavigate()
  const activeTab = tab || "summary"
  const [summary, setSummary] = useState(null)
  const [toast, setToast] = useState(null)
  const [isTranslateOpen, setIsTranslateOpen] = useState(false)

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const loadSummary = useCallback(async () => {
    try {
      const tour = await tripsApi.get(id);
      let resSummary = { participant_count: 0, booking_count: 0, expected_amount: 0, amount_paid: 0, amount_pending: 0 };
      try {
        resSummary = await tripsApi.getSummary(id);
      } catch {
        /* ignore fallback */
      }

      const extraBookings = await getInquiriesAndLocalBookingsForTour(id, tour.title, tour.destination);
      let participantCount = resSummary.participant_count || 0;
      let bookingCount = resSummary.booking_count || 0;
      let expectedAmount = resSummary.expected_amount || 0;
      let amountPaid = resSummary.amount_paid || 0;
      let amountPending = resSummary.amount_pending || 0;

      extraBookings.forEach(b => {
        participantCount += Number(b.numPeople || 1);
        bookingCount += 1;
        const price = Number(b.total_price || 400);
        expectedAmount += price;
        if (b.status === "confirmed" || b.status === "completed") {
          amountPaid += price;
        } else {
          amountPending += price;
        }
      });

      setSummary({
        ...tour,
        participant_count: participantCount,
        booking_count: bookingCount,
        expected_amount: expectedAmount,
        amount_paid: amountPaid,
        amount_pending: amountPending,
      });
    } catch {
      showToast("Failed to load tour details", "error");
    }
  }, [id, showToast]);

  useEffect(() => { loadSummary() }, [loadSummary])

  useEffect(() => {
    const handleStorageChange = () => { loadSummary() };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [loadSummary]);

  const renderTab = () => {
    switch (activeTab) {
      case "schedule": return <TourScheduleTab tourId={id} tourSummary={summary} showToast={showToast} />
      case "pricing": return <TourPricingTab tourId={id} tourSummary={summary} onUpdate={loadSummary} showToast={showToast} />
      case "seo": return <TourSeoTab tourId={id} tourSummary={summary} onUpdate={loadSummary} showToast={showToast} />
      case "bookings": return <TourBookingsTab tourId={id} tourTitle={summary?.title} tourCity={summary?.destination} showToast={showToast} />
      case "participants": return <TourParticipantsTab tourId={id} tourTitle={summary?.title} tourCity={summary?.destination} />
      case "messages": return <TourMessagesTab tourId={id} tourTitle={summary?.title} tourCity={summary?.destination} showToast={showToast} />
      case "opportunities": return <TourOpportunitiesTab tourId={id} showToast={showToast} />
      default: return null
    }
  }

  return (
    <DashboardShell>
      <div style={{ padding: "24px 32px", overflowY: "auto", flex: 1, minHeight: 0 }}>
        {toast && (
          <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? "#FDE8E8" : "#EAFDF4", border: `1px solid ${toast.type === "error" ? C.red : C.green}`, borderRadius: 8, padding: "12px 18px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", zIndex: 300 }}>
            <span style={{ fontSize: "0.82rem", fontWeight: 600, color: toast.type === "error" ? "#9B1C1C" : "#03543F" }}>{toast.message}</span>
          </div>
        )}

        {/* Back Button matching screenshot */}
        <button
          onClick={() => navigate("/catalogue/tours")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: "none",
            border: "none",
            color: C.muted,
            fontSize: "0.85rem",
            fontWeight: 600,
            cursor: "pointer",
            marginBottom: 20,
            fontFamily: "inherit",
          }}
        >
          <ArrowLeft size={16} /> {t("manage.back_to_tours", "Back to Tours")}
        </button>

        {/* Tabs Bar matching screenshot */}
        <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 24, overflowX: "auto" }}>
          {TABS.map(tabItem => (
            <button
              key={tabItem.key}
              onClick={() => navigate(`/manage-tour/${id}/${tabItem.key}`)}
              style={s.tab(activeTab === tabItem.key)}
            >
              {t(tabItem.labelKey, tabItem.label)}
            </button>
          ))}
        </div>

        {/* Tour Summary Panel always visible at top */}
        <TourSummaryPanel summary={summary} onOpenTranslate={() => setIsTranslateOpen(true)} />

        {/* Tab Content */}
        {renderTab()}

        {isTranslateOpen && summary && (
          <TripTranslationsModal
            trip={summary}
            onClose={() => setIsTranslateOpen(false)}
            showToast={showToast}
          />
        )}
      </div>
    </DashboardShell>
  )
}
