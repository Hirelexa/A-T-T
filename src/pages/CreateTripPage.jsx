import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import useTripsStore from '../features/my-trips/store/useTripsStore'
import CreateTripWizard from '../features/my-trips/components/wizard/CreateTripWizard'
import TripPreview from '../features/my-trips/components/TripPreview'

export default function CreateTripPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const openWizard = useTripsStore(state => state.openWizard)

  useEffect(() => {
    // Initialize the wizard data in the store
    openWizard(id)
  }, [id, openWizard])

  return (
    <div style={{ height: '100vh', overflowY: 'auto', background: '#fff', fontFamily: 'inherit' }}>
      <CreateTripWizard onRouteBack={() => navigate('/dashboard')} />
      <AnimatePresence>
        <TripPreview />
      </AnimatePresence>
    </div>
  )
}
