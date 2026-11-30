import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { trips } from "../data/trips"
import Ticker from "../components/Ticker"
import Footer from "../components/Footer"
import { NavRail } from "../components/NavRail"
import { motion, AnimatePresence } from "framer-motion"
import { authApi, bookingsApi, toursApi, paymentsApi } from "../lib/api"
import { formatDate } from "../utils/dates"
import DateInput from "../components/DateInput"
import { Star, X } from "lucide-react"


const DETAIL_TABS = ["PROGRAM", "HIGHLIGHTS", "HOTELS", "PRICE / TERMS", "ADD ONS"]

function parsePrice(p) {
  const n = Number(String(p ?? "").replace(/\./g, "").replace(/,/g, "."))
  return Number.isFinite(n) ? n : 0
}

export default function TripDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const trip = trips.find((t) => t.id === Number(id))
  const [activeTab, setActiveTab] = useState("PROGRAM")
  const [navTab, setNavTab] = useState("TRIPS")

  // ── Booking flow ──────────────────────────────────────
  const [showBooking, setShowBooking] = useState(false)
  const [departures, setDepartures] = useState([])
  const [departuresLoading, setDeparturesLoading] = useState(false)
  const [selectedTourId, setSelectedTourId] = useState("")
  const [booking, setBooking] = useState(null)
  const [participants, setParticipants] = useState([])
  const [participantForm, setParticipantForm] = useState({ first_name: "", last_name: "", passport_number: "", dob: "", nationality: "" })
  const [invoice, setInvoice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500) }

  useEffect(() => {
    if (!booking) return
    bookingsApi.listParticipants(booking.id).then(setParticipants).catch(() => setParticipants([]))
  }, [booking?.id])

  const openBooking = () => {
    const user = authApi.getUser()
    if (!user) {
      localStorage.setItem("artch.redirect", window.location.pathname)
      showToast("Please log in to book this trip", false)
      navigate("/signup")
      return
    }
    setShowBooking(true)
    if (departures.length === 0 && !booking) {
      setDeparturesLoading(true)
      toursApi.list()
        .then(list => setDepartures((list || []).filter(t => t.status !== "cancelled")))
        .catch(() => setDepartures([]))
        .finally(() => setDeparturesLoading(false))
    }
  }

  const confirmBooking = () => {
    if (!selectedTourId) { showToast("Please select a departure date", false); return }
    setBusy(true)
    bookingsApi.create({ tour_id: selectedTourId, total_price: parsePrice(trip.price), notes: `Booking for ${trip.title}` })
      .then(b => { setBooking(b); showToast("Booking confirmed!") })
      .catch(e => showToast(e.message, false))
      .finally(() => setBusy(false))
  }

  const handleAddParticipant = () => {
    if (!participantForm.first_name || !participantForm.last_name) { showToast("First and last name are required", false); return }
    setBusy(true)
    bookingsApi.addParticipant(booking.id, {
      first_name: participantForm.first_name,
      last_name: participantForm.last_name,
      passport_number: participantForm.passport_number || null,
      dob: participantForm.dob ? new Date(participantForm.dob).toISOString() : null,
      nationality: participantForm.nationality || null,
    })
      .then(p => {
        setParticipants(ps => [...ps, p])
        setParticipantForm({ first_name: "", last_name: "", passport_number: "", dob: "", nationality: "" })
        showToast("Participant added")
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setBusy(false))
  }

  const handleViewInvoice = () => {
    setBusy(true)
    bookingsApi.getInvoice(booking.id)
      .then(setInvoice)
      .catch(() => showToast("Invoice not generated yet", false))
      .finally(() => setBusy(false))
  }

  const handleDownloadInvoice = () => {
    paymentsApi.downloadInvoice(booking.id)
      .then(res => { if (!res.ok) throw new Error("Invoice not available yet"); return res.blob() })
      .then(blob => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `invoice-${booking.id}.pdf`
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
      })
      .catch(e => showToast(e.message, false))
  }

  if (!trip) {
    return <div style={{ padding: 40, color: "#000", fontFamily: "inherit" }}>Trip not found.</div>
  }

  const tabContent = {
    PROGRAM: (
      <div style={{ padding: "28px 32px" }}>
        {trip.program.map((p) => (
          <div key={p.day} style={{ marginBottom: "24px" }}>
            <div style={{ fontSize: "calc(0.65rem + 10px)", fontWeight: 700, color: "#2563EB", letterSpacing: "0.12em", marginBottom: "4px" }}>{p.day}</div>
            <div style={{ fontSize: "calc(0.8rem + 10px)", fontWeight: 700, color: "#000", marginBottom: "6px", letterSpacing: "0.06em" }}>{p.title}</div>
            <div style={{ fontSize: "calc(0.72rem + 10px)", color: "#4a5a99", lineHeight: 1.6 }}>{p.desc}</div>
            <div style={{ height: "1px", background: "#E2E5F0", marginTop: "20px" }} />
          </div>
        ))}
      </div>
    ),
    HIGHLIGHTS: (
      <div style={{ padding: "28px 32px" }}>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "18px" }}>ARCHITECTURAL HIGHLIGHTS</div>
        {trip.highlights.map((h, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
            <div style={{ width: 8, height: 8, background: "#2563EB", borderRadius: "50%", flexShrink: 0 }} />
            <span style={{ fontSize: "calc(0.75rem + 10px)", color: "#000", letterSpacing: "0.06em" }}>{h}</span>
          </div>
        ))}
      </div>
    ),
    HOTELS: (
      <div style={{ padding: "28px 32px" }}>
        {trip.hotels.map((h) => (
          <div key={h.name} style={{ marginBottom: "20px" }}>
            <div style={{ fontSize: "calc(0.8rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.06em", marginBottom: "4px" }}>{h.name}</div>
            <div style={{ fontSize: "calc(0.65rem + 10px)", color: "#2563EB", fontWeight: 700, letterSpacing: "0.1em", marginBottom: "6px" }}>{Array.from({ length: h.stars || 0 }, (_, k) => <Star key={k} size={18} fill="currentColor" style={{ marginRight: 2 }} />)}</div>
            <div style={{ fontSize: "calc(0.7rem + 10px)", color: "#4a5a99" }}>{h.location}</div>
          </div>
        ))}
      </div>
    ),
    "PRICE / TERMS": (
      <div style={{ padding: "28px 32px" }}>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "8px" }}>PRICE</div>
        <div style={{ fontSize: "calc(2rem + 10px)", fontWeight: 700, color: "#2563EB", marginBottom: "24px" }}>€ {trip.price}</div>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "10px" }}>INCLUDED</div>
        {trip.included.map((it) => (
          <div key={it} style={{ display: "flex", gap: "10px", marginBottom: "8px", fontSize: "calc(0.7rem + 10px)", color: "#4a5a99", alignItems: "center" }}>
            <span style={{ color: "#000" }}>+</span> {it}
          </div>
        ))}
        <div style={{ height: "1px", background: "#E2E5F0", margin: "16px 0" }} />
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "10px" }}>NOT INCLUDED</div>
        {trip.notIncluded.map((it) => (
          <div key={it} style={{ display: "flex", gap: "10px", marginBottom: "8px", fontSize: "calc(0.7rem + 10px)", color: "#4a5a99", alignItems: "center" }}>
            <span style={{ color: "#2563EB" }}>—</span> {it}
          </div>
        ))}
        <div style={{ marginTop: "28px" }}>
          <button className="pill-btn" onClick={openBooking} style={{ fontSize: "calc(0.72rem + 10px)", padding: "10px 28px" }}>
            {booking ? "VIEW MY BOOKING" : "BOOK THIS TRIP"}
          </button>
        </div>
      </div>
    ),
    "ADD ONS": (
      <div style={{ padding: "28px 32px" }}>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "18px" }}>OPTIONAL ADD-ONS</div>
        {["Private Architecture Consultation", "Extra Night in Hotel", "Photography Workshop", "Architectural Book Set"].map((item) => (
          <div key={item} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #E2E5F0" }}>
            <span style={{ fontSize: "calc(0.7rem + 10px)", color: "#000" }}>{item}</span>
            <button className="pill-btn" style={{ fontSize: "calc(0.6rem + 10px)", padding: "4px 14px" }}>+ ADD</button>
          </div>
        ))}
      </div>
    ),
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f5f5f5" }}>
      <Ticker />

      {/* Main: image + right panel */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>
        {/* Left: hero image — fixed, non-scrolling */}
        <div style={{ flex: "0 0 65%", position: "relative", background: "#E2E5F0" }}>
          <img
            src={trip.detailImage}
            alt=""
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            onError={e => { e.currentTarget.style.display = "none" }}
          />
          <button
            onClick={() => navigate("/trips")}
            style={{
              position: "absolute",
              top: "24px",
              left: "32px",
              zIndex: 10,
              background: "rgba(0, 0, 0, 0.5)",
              color: "#fff",
              border: "1.5px solid rgba(255, 255, 255, 0.8)",
              borderRadius: "999px",
              padding: "8px 18px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.75rem",
              fontWeight: 700,
              fontFamily: "inherit",
              letterSpacing: "0.08em",
              backdropFilter: "blur(4px)",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#fff"
              e.currentTarget.style.color = "#000"
              e.currentTarget.style.borderColor = "#fff"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(0, 0, 0, 0.5)"
              e.currentTarget.style.color = "#fff"
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.8)"
            }}
          >
            ← BACK TO TRIPS
          </button>
          <div style={{
            position: "absolute",
            bottom: "28px",
            left: "32px",
            color: "#fff",
            fontWeight: 700,
            fontSize: "clamp(1rem, 2.2vw, 1.6rem)",
            letterSpacing: "0.08em",
            textShadow: "0 2px 12px rgba(0,0,0,0.55)",
          }}>
            {trip.title}
          </div>
        </div>

        {/* Right: tab content + tab nav */}
        <div style={{ flex: 1, display: "flex", background: "#fff", overflow: "hidden" }}>
          {/* Content area — scrollable */}
          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {tabContent[activeTab]}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Tab nav columns */}
          <div style={{ display: "flex", borderLeft: "1.5px solid #E2E5F0" }}>
            {DETAIL_TABS.map((tab) => (
              <div
                key={tab}
                className="nav-col"
                onClick={() => setActiveTab(tab)}
                style={
                  activeTab === tab
                    ? { background: "#2563EB", color: "#fff" }
                    : {}
                }
              >
                <span className="dot" style={activeTab === tab ? { background: "#fff" } : {}} />
                <span
                  className="vert-text"
                  style={{
                    fontSize: "calc(0.65rem + 10px)",
                    color: activeTab === tab ? "#fff" : "#000",
                  }}
                >
                  {tab}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", bottom: 24, right: 24, zIndex: 9999,
          background: toast.ok ? "#22C55E" : "#2563EB", color: "#fff",
          padding: "12px 20px", borderRadius: 10, fontWeight: 700, fontSize: "0.85rem",
          fontFamily: "inherit", boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
        }}>
          {toast.msg}
        </div>
      )}

      {/* Booking modal */}
      {showBooking && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center" }}
          onClick={e => e.target === e.currentTarget && setShowBooking(false)}
        >
          <div style={{ background: "#fff", borderRadius: 14, width: 520, maxWidth: "94vw", maxHeight: "86vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.25)" }}>
            <div style={{ padding: "20px 26px", borderBottom: "1.5px solid #E2E5F0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: "1rem", fontWeight: 700, color: "#000", letterSpacing: "0.04em", fontFamily: "inherit" }}>
                {booking ? "YOUR BOOKING" : `BOOK: ${trip.title}`}
              </div>
              <button onClick={() => setShowBooking(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#000", display: "flex", padding: 0 }} aria-label="Close"><X size={18} /></button>
            </div>

            <div style={{ padding: "24px 26px" }}>
              {!booking ? (
                <>
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#000", letterSpacing: "0.08em", marginBottom: 12, fontFamily: "inherit" }}>
                    SELECT A DEPARTURE
                  </div>
                  {departuresLoading ? (
                    <div style={{ color: "#4a5a99", fontFamily: "inherit", padding: "16px 0" }}>Loading available departures…</div>
                  ) : departures.length === 0 ? (
                    <div style={{ color: "#4a5a99", fontFamily: "inherit", padding: "16px 0" }}>No departures are currently available for booking. Please check back later.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
                      {departures.map(t => (
                        <label key={t.id} style={{
                          display: "flex", alignItems: "center", gap: 12, padding: "12px 14px",
                          border: selectedTourId === t.id ? "1.5px solid #2563EB" : "1px solid #E2E5F0",
                          borderRadius: 8, cursor: "pointer", fontFamily: "inherit",
                        }}>
                          <input type="radio" name="tour" checked={selectedTourId === t.id} onChange={() => setSelectedTourId(t.id)} style={{ accentColor: "#2563EB" }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, color: "#000", fontSize: "0.85rem" }}>
                              {formatDate(t.departure_date)} → {formatDate(t.return_date)}
                            </div>
                            <div style={{ fontSize: "0.78rem", color: "#4a5a99", marginTop: 2 }}>
                              {Math.max((t.available_slots || 0) - (t.booked_slots || 0), 0)} spots left · {t.status}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                  <button onClick={confirmBooking} disabled={busy || departures.length === 0} className="pill-btn" style={{ width: "100%", padding: "12px 0", fontSize: "0.85rem" }}>
                    {busy ? "BOOKING…" : "CONFIRM BOOKING"}
                  </button>
                </>
              ) : (
                <>
                  <div style={{ background: "#F3FBF4", border: "1px solid #86EFAC", borderRadius: 8, padding: "12px 16px", marginBottom: 22, fontSize: "0.83rem", color: "#166534", fontFamily: "inherit" }}>
                    Booking #{booking.id.slice(0, 8)} confirmed · Status: {booking.status} · Total: € {booking.total_price}
                  </div>

                  {/* Participants */}
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#000", letterSpacing: "0.08em", marginBottom: 12, fontFamily: "inherit" }}>
                    PARTICIPANTS
                  </div>
                  {participants.length === 0 ? (
                    <div style={{ color: "#4a5a99", fontFamily: "inherit", fontSize: "0.83rem", marginBottom: 14 }}>No participants added yet.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
                      {participants.map(p => (
                        <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", background: "#f5f5f5", borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit" }}>
                          <span style={{ fontWeight: 700, color: "#000" }}>{p.first_name} {p.last_name}</span>
                          <span style={{ color: "#4a5a99" }}>{p.nationality || "—"}{p.passport_number ? ` · ${p.passport_number}` : ""}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
                    <input type="text" placeholder="First name" value={participantForm.first_name} onChange={e => setParticipantForm(f => ({ ...f, first_name: e.target.value }))} style={{ flex: "1 1 130px", height: 36, padding: "0 10px", border: "1px solid #E2E5F0", borderRadius: 6, fontFamily: "inherit", fontSize: "0.8rem" }} />
                    <input type="text" placeholder="Last name" value={participantForm.last_name} onChange={e => setParticipantForm(f => ({ ...f, last_name: e.target.value }))} style={{ flex: "1 1 130px", height: 36, padding: "0 10px", border: "1px solid #E2E5F0", borderRadius: 6, fontFamily: "inherit", fontSize: "0.8rem" }} />
                    <input type="text" placeholder="Passport #" value={participantForm.passport_number} onChange={e => setParticipantForm(f => ({ ...f, passport_number: e.target.value }))} style={{ flex: "1 1 110px", height: 36, padding: "0 10px", border: "1px solid #E2E5F0", borderRadius: 6, fontFamily: "inherit", fontSize: "0.8rem" }} />
                    <DateInput value={participantForm.dob} onChange={e => setParticipantForm(f => ({ ...f, dob: e.target.value }))} style={{ flex: "1 1 140px", height: 36, padding: "0 10px", border: "1px solid #E2E5F0", borderRadius: 6, fontFamily: "inherit", fontSize: "0.8rem" }} />
                    <input type="text" placeholder="Nationality" value={participantForm.nationality} onChange={e => setParticipantForm(f => ({ ...f, nationality: e.target.value }))} style={{ flex: "1 1 110px", height: 36, padding: "0 10px", border: "1px solid #E2E5F0", borderRadius: 6, fontFamily: "inherit", fontSize: "0.8rem" }} />
                    <button onClick={handleAddParticipant} disabled={busy} className="pill-btn" style={{ padding: "0 18px", fontSize: "0.78rem" }}>+ ADD</button>
                  </div>

                  {/* Invoice */}
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#000", letterSpacing: "0.08em", marginBottom: 12, fontFamily: "inherit" }}>
                    INVOICE
                  </div>
                  {invoice ? (
                    <div style={{ fontSize: "0.82rem", color: "#4a5a99", fontFamily: "inherit", marginBottom: 12 }}>
                      Invoice {invoice.number} · issued {formatDate(invoice.issued_at)}
                    </div>
                  ) : (
                    <div style={{ fontSize: "0.82rem", color: "#4a5a99", fontFamily: "inherit", marginBottom: 12 }}>
                      <button onClick={handleViewInvoice} disabled={busy} style={{ background: "none", border: "none", color: "#2563EB", fontWeight: 700, cursor: "pointer", fontFamily: "inherit", fontSize: "0.82rem", padding: 0 }}>Check invoice status</button>
                    </div>
                  )}
                  <button onClick={handleDownloadInvoice} className="pill-btn" style={{ width: "100%", padding: "10px 0", fontSize: "0.8rem" }}>DOWNLOAD INVOICE PDF</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
