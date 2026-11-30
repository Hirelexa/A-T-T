import { useNavigate } from 'react-router-dom'
import useTripsStore from '../features/my-trips/store/useTripsStore'
import Logo from '../components/Logo'
import { useLanguage } from '../i18n'
import { Bell, FileText, Puzzle, Compass, MapPin, Link as LinkIcon, Files, MessageCircle } from 'lucide-react'

export default function CreateOptionsPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const stored = (() => {
    try { const r = localStorage.getItem("artch.user"); return r ? JSON.parse(r) : null }
    catch { return null }
  })()

  const displayName = stored?.name?.trim() || stored?.email?.split("@")[0] || "Guest"
  const initial = displayName[0]?.toUpperCase() || "U"

  return (
    <div style={{ height: '100vh', background: '#F9FAFB', fontFamily: "inherit", display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
      <header style={{ height: 64, background: "#fff", borderBottom: "2px solid #E5E7EB", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <button onClick={() => navigate("/dashboard")} style={{ display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
          <Logo height={44} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#6B7280", fontFamily: "inherit" }}>
            ARTCHITECTOURS
          </span>
          <button style={{ width: 36, height: 36, borderRadius: "50%", background: "#111", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 900, border: "none", cursor: "pointer" }}>
            {initial}
          </button>
          <span style={{ color: "#6B7280", cursor: "pointer", display: "flex" }}><Bell size={20} /></span>
        </div>
      </header>

      <main style={{ flex: 1, display: 'flex', justifyContent: 'center', padding: '64px 20px' }}>
        <div style={{ width: '100%', maxWidth: 700 }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 20, marginTop: 0 }}>
            Sell to Travelers
          </h2>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#2563EB', display: 'flex' }}><FileText size={24} /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 4 }}>Full Trip</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit' }}>Build a complete trip to share with participants</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/create-trip')} 
              style={{ height: 40, padding: '0 24px', borderRadius: 6, border: 'none', background: '#22C55E', color: '#fff', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {t("actions.create", "Create")} {t("nav.trips", "Trip")}
            </button>
          </div>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#2563EB', display: 'flex' }}><Puzzle size={24} /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 4 }}>Make Your Own Trip</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit' }}>A configurable trip travellers customise and book themselves</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/mot/new')}
              style={{ height: 40, padding: '0 24px', borderRadius: 6, border: 'none', background: '#22C55E', color: '#fff', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Create MOT Trip
            </button>
          </div>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#2563EB', display: 'flex' }}><Compass size={24} /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 4 }}>Tour</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit' }}>Publish a guided tour to the tours website</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/create-tour')}
              style={{ height: 40, padding: '0 24px', borderRadius: 6, border: 'none', background: '#22C55E', color: '#fff', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {t("actions.create", "Create")} {t("nav.tours", "Tour")}
            </button>
          </div>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#2563EB', display: 'flex' }}><MapPin size={24} /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 4 }}>Destination</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit' }}>Add a city to the tours website's Destinations page</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/create-destination')}
              style={{ height: 40, padding: '0 24px', borderRadius: 6, border: 'none', background: '#22C55E', color: '#fff', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {t("actions.create", "Create")} {t("nav.destinations", "Destination")}
            </button>
          </div>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 48, boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#2563EB', display: 'flex' }}><LinkIcon size={24} /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 4 }}>Payment Link</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit', maxWidth: 300, lineHeight: 1.4 }}>Quickly create a payment link to collect a one-time payment</p>
              </div>
            </div>
            <button style={{ height: 40, padding: '0 24px', borderRadius: 6, border: '1.5px solid #2563EB', background: 'none', color: '#2563EB', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
              Create Payment Link
            </button>
          </div>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 20, marginTop: 0 }}>
            Collect from Business Partners
          </h2>

          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ color: '#2563EB', display: 'flex' }}><Files size={24} /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 4 }}>Business Payment Request</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit', maxWidth: 300, lineHeight: 1.4 }}>Create a request and attach an invoice to get paid by partners</p>
              </div>
            </div>
            <button style={{ height: 40, padding: '0 24px', borderRadius: 6, border: '1.5px solid #2563EB', background: 'none', color: '#2563EB', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
              Create Request
            </button>
          </div>
        </div>
      </main>

      {/* Floating Chat Button */}
      <div style={{ position: 'fixed', bottom: 24, right: 24 }}>
        <button style={{ width: 56, height: 56, borderRadius: '50%', background: '#2563EB', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', position: 'relative' }}>
          <MessageCircle size={24} color="#fff" />
          <span style={{ position: 'absolute', top: -2, right: -2, background: '#2563EB', color: '#fff', fontSize: '0.65rem', fontWeight: 700, width: 20, height: 20, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>3</span>
        </button>
      </div>
    </div>
  )
}
