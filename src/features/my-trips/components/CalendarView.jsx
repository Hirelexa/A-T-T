import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import useTripsStore from '../store/useTripsStore'
import { getCalendarDays, getMonthName, formatDate, STATUS_CONFIG } from '../utils/tripUtils'
import { X } from 'lucide-react'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function CalendarView() {
  const navigate = useNavigate()
  const { trips, openPreview, currentView } = useTripsStore()
  const today = new Date('2025-06-10')
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selectedTrip, setSelectedTrip] = useState(null)

  const filteredTrips = trips.filter(t => t.status === currentView)
  const days = getCalendarDays(year, month)

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  function getTripsForDay(day) {
    if (!day) return []
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    return filteredTrips.filter(t => t.startDate === dateStr)
  }

  const isToday = (day) => {
    return day === today.getDate() && month === today.getMonth() && year === today.getFullYear()
  }

  return (
    <div>
      {/* Month nav */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={prevMonth}
            style={{ width: 36, height: 36, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: '1rem', color: '#374151' }}
          >
            ‹
          </button>
          <button
            onClick={nextMonth}
            style={{ width: 36, height: 36, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: '1rem', color: '#374151' }}
          >
            ›
          </button>
          <button style={{ height: 36, padding: '0 16px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, color: '#374151', fontFamily: 'inherit' }}>
            Today
          </button>
        </div>
        
        <h2 style={{ margin: 0, fontFamily: 'inherit', fontSize: '1rem', fontWeight: 600, color: '#374151' }}>
          {getMonthName(month)} {year}
        </h2>
        
        <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', height: 36, background: '#fff' }}>
          <button style={{ padding: '0 16px', border: 'none', cursor: 'pointer', background: '#fff', color: '#2563EB', fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600 }}>
            Month
          </button>
          <button style={{ padding: '0 16px', border: 'none', borderLeft: '1px solid #E5E7EB', cursor: 'pointer', background: '#fff', color: '#6B7280', fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 500 }}>
            Week
          </button>
        </div>
      </div>

      {/* Calendar grid */}
      <div style={{ background: '#fff', border: '1.5px solid #E5E7EB', borderRadius: 12, overflow: 'hidden' }}>
        {/* Weekday headers */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#F0F2FA' }}>
          {WEEKDAYS.map(d => (
            <div key={d} style={{
              padding: '10px 0', textAlign: 'center', fontSize: '0.6rem',
              fontWeight: 700, color: '#6B7280', fontFamily: 'inherit',
              letterSpacing: '0.1em', textTransform: 'uppercase',
              borderRight: '1px solid #E5E7EB',
            }}>
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {days.map((day, idx) => {
            const dayTrips = day ? getTripsForDay(day) : []
            const today_ = isToday(day)
            return (
              <div
                key={idx}
                style={{
                  minHeight: 88, padding: '6px 4px', borderRight: '1px solid #F0F2FA',
                  borderBottom: '1px solid #F0F2FA',
                  background: today_ ? '#EEF2FF' : '#fff',
                  position: 'relative',
                }}
              >
                {day && (
                  <>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: today_ ? '#000' : 'transparent',
                      color: today_ ? '#fff' : '#374151',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.72rem', fontWeight: today_ ? 700 : 400,
                      fontFamily: 'inherit', marginBottom: 4, marginLeft: 'auto',
                      marginRight: 2,
                    }}>
                      {day}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {dayTrips.slice(0, 2).map(trip => {
                        const cfg = STATUS_CONFIG[trip.status] || STATUS_CONFIG.upcoming
                        return (
                          <button
                            key={trip.id}
                            onClick={() => setSelectedTrip(trip)}
                            title={trip.title}
                            style={{
                              width: '100%', padding: '2px 4px', borderRadius: 3,
                              background: cfg.bg, color: cfg.color,
                              border: 'none', cursor: 'pointer', textAlign: 'left',
                              fontSize: '0.58rem', fontWeight: 700, fontFamily: 'inherit',
                              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}
                          >
                            {trip.title}
                          </button>
                        )
                      })}
                      {dayTrips.length > 2 && (
                        <span style={{ fontSize: '0.55rem', color: '#6B7280', fontFamily: 'inherit', paddingLeft: 4 }}>
                          +{dayTrips.length - 2} more
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Trip detail drawer on click */}
      <AnimatePresence>
        {selectedTrip && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTrip(null)}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 200 }}
            />
            <motion.div
              key="drawer"
              initial={{ opacity: 0, x: 320 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 320 }}
              transition={{ duration: 0.25 }}
              style={{
                position: 'fixed', right: 0, top: 0, bottom: 0, width: 340,
                background: '#fff', borderLeft: '2px solid #E2E5F0', zIndex: 201,
                display: 'flex', flexDirection: 'column', fontFamily: 'inherit',
              }}
            >
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>Trip Details</h3>
                <button onClick={() => setSelectedTrip(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', padding: 0 }} aria-label="Close"><X size={16} /></button>
              </div>
              {selectedTrip.coverImage && (
                <div style={{ height: 160, overflow: 'hidden', flexShrink: 0 }}>
                  <img src={selectedTrip.coverImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
                <h2 style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{selectedTrip.title}</h2>
                <p style={{ margin: '0 0 16px', fontSize: '0.72rem', color: '#6B7280', fontFamily: 'inherit' }}>{selectedTrip.destination}</p>
                {[
                  ['Trip ID', selectedTrip.id],
                  ['Start', formatDate(selectedTrip.startDate)],
                  ['End', formatDate(selectedTrip.endDate)],
                  ['Duration', `${selectedTrip.duration} days`],
                  ['Owner', selectedTrip.owner],
                  ['Price', `$${selectedTrip.price?.toLocaleString()}`],
                  ['Participants', `${selectedTrip.participants?.current || 0}/${selectedTrip.participants?.max || 0}`],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F3F4F6' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'inherit' }}>{label}</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>{value}</span>
                  </div>
                ))}
              </div>
              <div style={{ padding: '14px 20px', borderTop: '1px solid #E5E7EB', display: 'flex', gap: 8 }}>
                <button
                  onClick={() => { openPreview(selectedTrip.id); setSelectedTrip(null) }}
                  style={{ flex: 1, height: 38, borderRadius: 6, background: '#F0F2FA', color: '#000', border: '1.5px solid #E2E5F0', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.65rem', fontWeight: 700 }}
                >
                  Preview
                </button>
                <button
                  onClick={() => { navigate('/edit-trip/' + selectedTrip.id); setSelectedTrip(null) }}
                  style={{ flex: 1, height: 38, borderRadius: 6, background: '#000', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.65rem', fontWeight: 700 }}
                >
                  Manage
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
