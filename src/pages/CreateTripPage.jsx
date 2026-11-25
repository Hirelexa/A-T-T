import { useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import useTripsStore from '../features/my-trips/store/useTripsStore'
import CreateTripWizard from '../features/my-trips/components/wizard/CreateTripWizard'
import TripPreview from '../features/my-trips/components/TripPreview'
import ToastProvider from '../features/my-trips/components/ToastProvider'
import { DashboardShell } from '../components/DashboardShell'

export default function CreateTripPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const offered = searchParams.get('offered')
  const openWizard = useTripsStore(state => state.openWizard)

  useEffect(() => {
    // Initialize the wizard data in the store. ?offered=catalogue (from the
    // Catalogue tab's "Add Catalogue Trip") starts a new trip without dates.
    const preset = !id && ['catalogue', 'oneTime', 'recurring'].includes(offered) ? { tripOffered: offered } : null
    openWizard(id, preset)
  }, [id, offered, openWizard])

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
        {/* Save / publish results (e.g. "Draft saved", Trip ID already used). */}
        <ToastProvider />
      </div>
    </DashboardShell>
  )
}
