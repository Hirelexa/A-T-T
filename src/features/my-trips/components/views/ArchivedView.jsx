import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from '../../store/useTripsStore'
import TripCard from '../TripCard'
import TripsToolbar from '../TripsToolbar'

export default function ArchivedView() {
  const { getFilteredTrips } = useTripsStore()
  const trips = getFilteredTrips()

  return (
    <div>
      <TripsToolbar showViewToggle={false} />

      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontFamily: 'inherit', fontSize: '1.4rem', fontWeight: 600, color: '#4B5563', letterSpacing: '-0.01em' }}>
          Archived Trips
        </h1>
      </div>

      <AnimatePresence mode="popLayout">
        {trips.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              borderRadius: 4, border: '1px solid #E5E7EB', background: '#fff',
              minHeight: 180, display: 'flex', flexDirection: 'column',
              alignItems: 'flex-start', justifyContent: 'center', padding: '0 40px',
            }}
          >
            <h3 style={{ margin: '0 0 16px 0', fontFamily: 'inherit', fontSize: '1rem', fontWeight: 600, color: '#6B7280' }}>
              No trips found
            </h3>
            <p style={{ margin: 0, fontFamily: 'inherit', fontSize: '0.8rem', color: '#9CA3AF', fontWeight: 500 }}>
              You don't have any archived trips
            </p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {trips.map(trip => (
              <TripCard key={trip.id} trip={trip} variant="archived" layout="list" />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
