import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import useTripsStore from '../../store/useTripsStore'
import TripCard from '../TripCard'
import TripsToolbar from '../TripsToolbar'
import { PenLine } from 'lucide-react'

export default function DraftView() {
  const navigate = useNavigate()
  const { getFilteredTrips } = useTripsStore()
  const trips = getFilteredTrips()

  return (
    <div>
      <TripsToolbar showViewToggle={false} showFilters={false} showSort={false} />

      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontFamily: 'inherit', fontSize: '1.4rem', fontWeight: 600, color: '#4B5563', letterSpacing: '-0.01em' }}>
          Draft Trips
        </h1>
      </div>

      <AnimatePresence mode="popLayout">
        {trips.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              borderRadius: 16, border: '1.5px dashed #D97706', background: '#FFFBEB',
              minHeight: 280, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 40,
            }}
          >
            <div style={{ marginBottom: 12, display: 'flex', color: '#92400E' }}><PenLine size={40} strokeWidth={1.5} /></div>
            <h3 style={{ margin: '0 0 8px', fontFamily: 'inherit', fontSize: '0.95rem', fontWeight: 700, color: '#92400E' }}>
              No drafts
            </h3>
            <p style={{ margin: '0 0 20px', fontFamily: 'inherit', fontSize: '0.78rem', color: '#92400E', opacity: 0.8, maxWidth: 300 }}>
              Start creating a trip and save it as a draft to continue later.
            </p>
            <button
              onClick={() => navigate('/create-trip')}
              style={{
                height: 40, padding: '0 20px', borderRadius: 8, background: '#D97706',
                color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase',
              }}
            >
              Start a New Trip
            </button>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {trips.map(trip => (
              <TripCard key={trip.id} trip={trip} variant="draft" layout="list" />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
