import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import useTripsStore from '../features/my-trips/store/useTripsStore'
import CreateTripWizard from '../features/my-trips/components/wizard/CreateTripWizard'
import TripPreview from '../features/my-trips/components/TripPreview'
import { DashboardShell } from '../components/DashboardShell'

export default function CreateTripPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const openWizard = useTripsStore(state => state.openWizard)

  useEffect(() => {
    // Initialize the wizard data in the store
    openWizard(id)
  }, [id, openWizard])

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
        {/* key={id} forces a full remount when switching between trips (or from
            edit to a fresh create) — several wizard steps seed local component
            state from wizardData only once at mount (e.g. Step1Basics' `photos`),
            so without a remount they keep showing the previously-edited trip's
            data instead of picking up the newly loaded one. */}
        <CreateTripWizard key={id || 'new'} onRouteBack={() => navigate(-1)} />
        <AnimatePresence>
          <TripPreview />
        </AnimatePresence>
      </div>
    </DashboardShell>
  )
}
