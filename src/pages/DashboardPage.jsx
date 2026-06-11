import { DashboardShell } from '../components/DashboardShell'
import MyTripsModule from '../features/my-trips'

export default function DashboardPage() {
  return (
    <DashboardShell>
      <MyTripsModule />
    </DashboardShell>
  )
}
