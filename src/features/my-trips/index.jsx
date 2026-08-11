import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from './store/useTripsStore'
import { subscribeRealtime } from '../../lib/realtime'

const TRIP_LIVE_EVENTS = new Set(['trip.created', 'trip.updated', 'trip.deleted'])
import TripsSidebar from './components/TripsSidebar'
import UpcomingView from './components/views/UpcomingView'
import PastView from './components/views/PastView'
import DraftView from './components/views/DraftView'
import DeactivatedView from './components/views/DeactivatedView'
import ArchivedView from './components/views/ArchivedView'
import JoinedView from './components/views/JoinedView'

import TripPreview from './components/TripPreview'
import ToastProvider from './components/ToastProvider'

function MainContent() {
  const { currentView } = useTripsStore()

  const views = {
    upcoming:    <UpcomingView />,
    active:      <UpcomingView />,
    past:        <PastView />,
    draft:       <DraftView />,
    deactivated: <DeactivatedView />,
    archived:    <ArchivedView />,
    joined:      <JoinedView />,
  }

  return (
    <main style={{ flex: 1, minWidth: 0, padding: '24px 28px', overflowY: 'auto' }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentView}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
        >
          {views[currentView] || <UpcomingView />}
        </motion.div>
      </AnimatePresence>
    </main>
  )
}

export default function MyTripsModule() {
  const initFromAPI = useTripsStore(s => s.initFromAPI)
  useEffect(() => { initFromAPI() }, [])

  // Live updates: another admin creating/editing/deleting a trip refreshes
  // this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (TRIP_LIVE_EVENTS.has(event_type)) {
        useTripsStore.getState().fetchTripsFromAPI()
      }
    })
    return unsubscribe
  }, [])

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative' }}>
      <TripsSidebar />
      <MainContent />

      {/* Portaled overlays */}
      <AnimatePresence>
        <TripPreview />
      </AnimatePresence>
      <ToastProvider />
    </div>
  )
}
