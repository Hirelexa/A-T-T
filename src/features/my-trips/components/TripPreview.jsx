import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import useTripsStore from '../store/useTripsStore'
import SlideshowImage from '../../../components/SlideshowImage'
import { formatDate, formatPrice, STATUS_CONFIG, TAG_COLORS } from '../utils/tripUtils'
import { X, Check, MapPin, Lock, Globe } from 'lucide-react'

function PreviewSection({ title, children }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <h3 style={{ margin: '0 0 14px', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', letterSpacing: '0.14em', textTransform: 'uppercase', borderBottom: '1px solid #E5E7EB', paddingBottom: 10 }}>
        {title}
      </h3>
      {children}
    </div>
  )
}

export default function TripPreview() {
  const navigate = useNavigate()
  const { previewTripId, closePreview, getTripById } = useTripsStore()
  const trip = getTripById(previewTripId)

  if (!previewTripId) return null

  const cfg = STATUS_CONFIG[trip?.status] || STATUS_CONFIG.upcoming

  return (
    <>
      <motion.div
        key="preview-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 400, backdropFilter: 'blur(2px)' }}
        onClick={closePreview}
      />
      <motion.div
        key="preview-panel"
        initial={{ opacity: 0, x: '100%' }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: '100%' }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        style={{
          position: 'fixed', right: 0, top: 0, bottom: 0, width: '100%', maxWidth: 680,
          background: '#F0F2FA', zIndex: 401,
          display: 'flex', flexDirection: 'column',
          fontFamily: "inherit",
          boxShadow: '-4px 0 40px rgba(0,0,0,0.12)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ background: '#fff', borderBottom: '2px solid #000', padding: '0 20px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ padding: '3px 8px', borderRadius: 999, fontSize: '0.58rem', fontWeight: 700, background: cfg.bg, color: cfg.color, fontFamily: 'inherit' }}>
              PREVIEW
            </span>
            <h2 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>
              {trip?.title || 'Trip Preview'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {trip?.status !== 'past' && trip?.status !== 'archived' && (
              <button
                onClick={() => { closePreview(); navigate('/edit-trip/' + trip.id) }}
                style={{ height: 36, padding: '0 14px', borderRadius: 6, background: '#000', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.62rem', fontWeight: 700 }}
              >
                Edit
              </button>
            )}
            <button onClick={closePreview} style={{ width: 36, height: 36, border: '1.5px solid #E5E7EB', borderRadius: 8, background: '#fff', cursor: 'pointer', color: '#6B7280', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Close"><X size={16} /></button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {!trip ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <p style={{ color: '#9CA3AF', fontFamily: 'inherit', fontSize: '0.82rem' }}>Trip not found.</p>
            </div>
          ) : (
            <>
              {/* Banner */}
              <div style={{ height: 220, position: 'relative', background: '#E5E7EB', flexShrink: 0 }}>
                {(trip.gallery?.length > 0 || trip.coverImage) && (
                  <SlideshowImage images={trip.gallery?.length > 0 ? trip.gallery : [trip.coverImage]} alt={trip.title} />
                )}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.7))' }} />
                <div style={{ position: 'absolute', bottom: 20, left: 20, right: 20 }}>
                  <h1 style={{ margin: '0 0 4px', fontSize: '1.2rem', fontWeight: 700, color: '#fff', fontFamily: 'inherit', lineHeight: 1.3 }}>{trip.title}</h1>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'rgba(255,255,255,0.85)', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {trip.destination}</p>
                </div>
                <div style={{ position: 'absolute', top: 14, right: 14 }}>
                  <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: '0.58rem', fontWeight: 700, background: cfg.bg, color: cfg.color, fontFamily: 'inherit' }}>
                    {cfg.label}
                  </span>
                </div>
              </div>

              {/* Content sections */}
              <div style={{ padding: '24px 20px' }}>

                {/* Quick facts */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 24 }}>
                  {[
                    ['Trip ID', trip.id],
                    ['Type', trip.tripType || '—'],
                    ['Start', formatDate(trip.startDate)],
                    ['End', formatDate(trip.endDate)],
                    ['Duration', `${trip.duration} days`],
                    ['Price', formatPrice(trip.price, trip.currency)],
                    ['Owner', trip.owner || '—'],
                    ['Visibility', trip.visibility === 'private' ? <><Lock size={11} style={{ verticalAlign: '-1px' }} /> Private</> : <><Globe size={11} style={{ verticalAlign: '-1px' }} /> Public</>],
                  ].map(([label, value]) => (
                    <motion.div 
                      key={label} 
                      whileHover={{ y: -2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                      style={{ padding: '10px 12px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, transition: 'border-color 0.2s' }}
                    >
                      <p style={{ margin: 0, fontSize: '0.55rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'inherit' }}>{label}</p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.72rem', fontWeight: 700, color: '#374151', fontFamily: 'inherit' }}>{value}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Tags */}
                {trip.tags?.length > 0 && (
                  <PreviewSection title="Tags">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {trip.tags.map(tag => (
                        <span key={tag} style={{ padding: '4px 10px', borderRadius: 999, fontSize: '0.62rem', fontWeight: 700, background: '#F0F2FA', color: TAG_COLORS[tag] || '#000', border: `1.5px solid ${TAG_COLORS[tag] || '#E2E5F0'}40`, fontFamily: 'inherit', textTransform: 'capitalize' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </PreviewSection>
                )}

                {/* About */}
                {trip.about && (
                  <PreviewSection title="About This Trip">
                    <p style={{ margin: 0, fontSize: '0.78rem', color: '#374151', fontFamily: 'inherit', lineHeight: 1.7 }}>{trip.about}</p>
                  </PreviewSection>
                )}

                {/* Participants */}
                <PreviewSection title="Availability">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                    <div style={{ flex: 1, height: 8, background: '#E5E7EB', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: '#000', borderRadius: 999, width: `${Math.min(100, ((trip.participants?.current || 0) / (trip.participants?.max || 1)) * 100)}%` }} />
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#374151', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                      {trip.participants?.current || 0} / {trip.participants?.max || 0} participants
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.62rem', color: '#9CA3AF', fontFamily: 'inherit' }}>
                    Group size: {trip.groupSize?.min}–{trip.groupSize?.max} people
                  </p>
                </PreviewSection>

                {/* Itinerary */}
                {trip.itinerary?.length > 0 && (
                  <PreviewSection title="Itinerary">
                    {trip.itinerary.map(day => (
                      <motion.div 
                        key={day.day} 
                        whileHover={{ y: -2, x: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                        style={{ display: 'flex', gap: 12, marginBottom: 12, padding: '10px 12px', background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB' }}
                      >
                        <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#000', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, fontFamily: 'inherit', flexShrink: 0 }}>{day.day}</span>
                        <div>
                          <p style={{ margin: '0 0 3px', fontSize: '0.72rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{day.title}</p>
                          {day.description && <p style={{ margin: 0, fontSize: '0.68rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.5 }}>{day.description}</p>}
                        </div>
                      </motion.div>
                    ))}
                  </PreviewSection>
                )}

                {/* Included / Not included */}
                {(trip.includedItems?.length > 0 || trip.notIncludedItems?.length > 0) && (
                  <PreviewSection title="What's Included">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      {trip.includedItems?.length > 0 && (
                        <div>
                          <p style={{ margin: '0 0 8px', fontSize: '0.62rem', fontWeight: 700, color: '#16A34A', fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 4 }}><Check size={12} /> Included</p>
                          {trip.includedItems.map((item, i) => (
                            <p key={i} style={{ margin: '0 0 5px', fontSize: '0.72rem', color: '#374151', fontFamily: 'inherit', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                              <Check size={13} color="#16A34A" style={{ flexShrink: 0, marginTop: 1 }} /> {item.label || item}
                            </p>
                          ))}
                        </div>
                      )}
                      {trip.notIncludedItems?.length > 0 && (
                        <div>
                          <p style={{ margin: '0 0 8px', fontSize: '0.62rem', fontWeight: 700, color: '#2563EB', fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 4 }}><X size={12} /> Not Included</p>
                          {trip.notIncludedItems.map((item, i) => (
                            <p key={i} style={{ margin: '0 0 5px', fontSize: '0.72rem', color: '#374151', fontFamily: 'inherit', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                              <X size={13} color="#2563EB" style={{ flexShrink: 0, marginTop: 1 }} /> {item.label || item}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  </PreviewSection>
                )}

                {/* Packages */}
                {trip.packages?.length > 0 && (
                  <PreviewSection title="Packages">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {trip.packages.map(pkg => (
                        <motion.div 
                          key={pkg.id} 
                          whileHover={{ scale: 1.01, boxShadow: '0 6px 16px rgba(0,0,0,0.06)' }}
                          style={{ padding: '14px', background: '#fff', border: '1.5px solid #E5E7EB', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                          <div>
                            <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{pkg.name}</p>
                            {pkg.description && <p style={{ margin: '3px 0 0', fontSize: '0.65rem', color: '#6B7280', fontFamily: 'inherit' }}>{pkg.description}</p>}
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#000', fontFamily: 'inherit' }}>${pkg.price?.toLocaleString()}</p>
                            <p style={{ margin: '2px 0 0', fontSize: '0.6rem', color: '#9CA3AF', fontFamily: 'inherit', textTransform: 'uppercase' }}>{pkg.availability}</p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </PreviewSection>
                )}

                {/* Add-ons */}
                {trip.addons?.length > 0 && (
                  <PreviewSection title="Optional Add-ons">
                    {trip.addons.map(ao => (
                      <motion.div 
                        key={ao.id} 
                        whileHover={{ y: -2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, marginBottom: 8 }}
                      >
                        <div>
                          <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>{ao.name}</p>
                          {ao.description && <p style={{ margin: '2px 0 0', fontSize: '0.62rem', color: '#9CA3AF', fontFamily: 'inherit' }}>{ao.description}</p>}
                        </div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#000', fontFamily: 'inherit' }}>
                          +${ao.price} {ao.pricingType === 'per_participant' ? '/person' : '/booking'}
                        </span>
                      </motion.div>
                    ))}
                  </PreviewSection>
                )}

                {/* Cancellation */}
                {trip.cancellationCharges && (
                  <PreviewSection title="Cancellation Policy">
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#374151', fontFamily: 'inherit', lineHeight: 1.6 }}>{trip.cancellationCharges}</p>
                  </PreviewSection>
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </>
  )
}
