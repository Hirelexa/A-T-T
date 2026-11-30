import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from '../../store/useTripsStore'
import TripCard from '../TripCard'
import TripsToolbar from '../TripsToolbar'
import { formatRevenue } from '../../utils/tripUtils'
import { ClipboardList } from 'lucide-react'

export default function PastView() {
  const { getFilteredTrips, getCounts } = useTripsStore()
  const trips = getFilteredTrips()

  return (
    <div>
      <TripsToolbar showViewToggle={false} />

      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontFamily: 'inherit', fontSize: '1.4rem', fontWeight: 600, color: '#4B5563', letterSpacing: '-0.01em' }}>
          Past Trips
        </h1>
      </div>

      <AnimatePresence mode="popLayout">
        {trips.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              borderRadius: 16, border: '1.5px solid #E5E7EB', background: '#F8F9FB',
              minHeight: 220, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 40,
            }}
          >
            <div style={{ marginBottom: 12, opacity: 0.5, display: 'flex' }}><ClipboardList size={40} strokeWidth={1.5} /></div>
            <p style={{ margin: 0, fontFamily: 'inherit', fontSize: '0.82rem', color: '#6B7280' }}>
              No past trips found matching your search.
            </p>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {trips.map(trip => (
              <TripCard key={trip.id} trip={trip} variant="past" layout="list" />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
