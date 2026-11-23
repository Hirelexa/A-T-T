import { forwardRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import useTripsStore from '../../store/useTripsStore'
import TripCard from '../TripCard'
import TripsToolbar from '../TripsToolbar'
import CalendarView from '../CalendarView'

const EmptyUpcoming = forwardRef(function EmptyUpcoming({ onCreateTrip }, ref) {
  return (
    <div style={{
      marginTop: 24, borderRadius: 16, border: '1.5px solid #E5E7EB',
      background: '#F8F9FB', minHeight: 380, padding: 48,
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', textAlign: 'center',
    }}>
      <div style={{ fontSize: '3.5rem', marginBottom: 16, opacity: 0.5 }}>✈</div>
      <h3 style={{ margin: '0 0 8px', fontFamily: 'inherit', fontSize: '1.1rem', fontWeight: 700, color: '#111' }}>
        No upcoming trips yet
      </h3>
      <p style={{ margin: '0 0 28px', fontFamily: 'inherit', fontSize: '0.82rem', color: '#6B7280', maxWidth: 360 }}>
        Create your first trip and start accepting participants.
      </p>
      <button
        onClick={onCreateTrip}
        style={{
          height: 44, padding: '0 24px', borderRadius: 8, background: '#16A34A',
          color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
          fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
        }}
      >
        + Create Your First Trip
      </button>
    </div>
  )
})

export default function UpcomingView() {
  const navigate = useNavigate()
  const { currentView, getFilteredTrips, viewMode, setViewMode } = useTripsStore()
  const trips = getFilteredTrips()
  const title = currentView === 'active' ? 'Active Trips' : 'Catalogue Trips'

  return (
    <div>
      <TripsToolbar showViewToggle={false} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontFamily: 'inherit', fontSize: '1.4rem', fontWeight: 600, color: '#374151', letterSpacing: '-0.01em' }}>
          {title}
        </h1>
        
        <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', height: 40, background: '#fff' }}>
          <button
            onClick={() => setViewMode('list')}
            title="List view"
            style={{
              padding: '0 16px', border: 'none', cursor: 'pointer',
              background: viewMode === 'list' ? '#2563EB' : '#fff',
              color: viewMode === 'list' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>☷</span> List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            title="Calendar view"
            style={{
              padding: '0 16px', border: 'none', borderLeft: '1px solid #E5E7EB',
              cursor: 'pointer', background: viewMode === 'calendar' ? '#2563EB' : '#fff',
              color: viewMode === 'calendar' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: '1rem', fontWeight: 400, lineHeight: 1 }}>📅</span> Calendar
          </button>
          <button
            onClick={() => setViewMode('grid')}
            title="Grid view"
            style={{
              padding: '0 16px', border: 'none', borderLeft: '1px solid #E5E7EB',
              cursor: 'pointer', background: viewMode === 'grid' ? '#2563EB' : '#fff',
              color: viewMode === 'grid' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>⊞</span> Grid
          </button>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <CalendarView />
      ) : (
        <AnimatePresence mode="popLayout">
          {trips.length === 0 ? (
            <EmptyUpcoming onCreateTrip={() => navigate('/create-trip')} />
          ) : (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              style={viewMode === 'grid' ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 } : {}}
            >
              {trips.map(trip => (
                <TripCard key={trip.id} trip={trip} variant="upcoming" layout={viewMode === 'grid' ? 'grid' : 'list'} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
