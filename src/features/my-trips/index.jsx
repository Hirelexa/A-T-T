import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from './store/useTripsStore'
import TripsSidebar from './components/TripsSidebar'
import UpcomingView from './components/views/UpcomingView'
import PastView from './components/views/PastView'
import DraftView from './components/views/DraftView'
import DeactivatedView from './components/views/DeactivatedView'
import ArchivedView from './components/views/ArchivedView'
import JoinedView from './components/views/JoinedView'
import CreateTripWizard from './components/wizard/CreateTripWizard'
import TripPreview from './components/TripPreview'
import ToastProvider from './components/ToastProvider'

function VerificationBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
        gap: 10, background: '#FEF3C7', border: '1.5px solid #FCD34D', borderRadius: 10,
        padding: '12px 16px', marginBottom: 20,
      }}
    >
      <p style={{ margin: 0, fontSize: '0.72rem', color: '#92400E', fontFamily: 'inherit', lineHeight: 1.5 }}>
        <strong>⚠ Your account is not verified.</strong> Trip pages won't be visible until verification is complete.
      </p>
      <button
        style={{ height: 36, padding: '0 14px', borderRadius: 6, background: '#fff', border: '1.5px solid #D97706', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.62rem', fontWeight: 700, color: '#92400E', whiteSpace: 'nowrap' }}
        onClick={() => alert('Verification flow started — check your email.')}
      >
        Start Verification
      </button>
    </motion.div>
  )
}

function MainContent() {
  const { currentView } = useTripsStore()

  const views = {
    upcoming:    <UpcomingView />,
    past:        <PastView />,
    draft:       <DraftView />,
    deactivated: <DeactivatedView />,
    archived:    <ArchivedView />,
    joined:      <JoinedView />,
  }

  return (
    <main style={{ flex: 1, minWidth: 0, padding: '24px 28px', overflowY: 'auto' }}>
      <VerificationBanner />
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
  const { fetchTripsFromAPI } = useTripsStore()

  useEffect(() => {
    fetchTripsFromAPI()
  }, [])

  return (
    <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative' }}>
      <TripsSidebar />
      <MainContent />

      {/* Portaled overlays */}
      <AnimatePresence>
        <CreateTripWizard />
      </AnimatePresence>
      <AnimatePresence>
        <TripPreview />
      </AnimatePresence>
      <ToastProvider />
    </div>
  )
}
