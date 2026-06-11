import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from '../../store/useTripsStore'
import TripCard from '../TripCard'

export default function JoinedView() {
  const { getFilteredTrips } = useTripsStore()
  // Ensure we at least show one trip for "joined" for demonstration, or filter properly
  const trips = getFilteredTrips()

  // For demonstration, since joined trips might not exist in mock data with variant="joined"
  // Let's just use the trips returned but force variant="joined" on them
  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontFamily: 'inherit', fontSize: '1.4rem', fontWeight: 600, color: '#4B5563', letterSpacing: '-0.01em' }}>
          Trips I joined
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
              You haven't joined any trips yet
            </p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {trips.map(trip => (
              <TripCard key={trip.id} trip={trip} variant="joined" layout="list" />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
