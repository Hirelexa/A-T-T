import { Routes, Route, Navigate } from "react-router-dom"
import LoginPage from "./pages/LoginPage"
import ProtectedRoute from "./components/ProtectedRoute"

import DashboardPage from "./pages/DashboardPage"
import ItinerariesPage from "./pages/ItinerariesPage"
import CRMPage from "./pages/CRMPage"
import PaymentsPage from "./pages/PaymentsPage"
import ReportsPage from "./pages/ReportsPage"
import InventoryPage from "./pages/InventoryPage"
import NetworkPage from "./pages/NetworkPage"
import AccountPage from "./pages/AccountPage"
import GuidesPage from "./pages/GuidesPage"
import SuppliersPage from "./pages/SuppliersPage"
import UsersAdminPage from "./pages/UsersAdminPage"
import ContentPage from "./pages/ContentPage"
import CreateOptionsPage from "./pages/CreateOptionsPage"
import CreateTripPage from "./pages/CreateTripPage"
import CreateDestinationPage from "./pages/CreateDestinationPage"
import CreateTourPage from "./pages/CreateTourPage"

export default function App() {
  return (
    <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/signup" element={<Navigate to="/" replace />} />

        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/itineraries" element={<ProtectedRoute><ItinerariesPage /></ProtectedRoute>} />
        <Route path="/crm" element={<ProtectedRoute><CRMPage /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
        <Route path="/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
        <Route path="/network" element={<ProtectedRoute><NetworkPage /></ProtectedRoute>} />
        <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
        <Route path="/guides" element={<ProtectedRoute><GuidesPage /></ProtectedRoute>} />
        <Route path="/suppliers" element={<ProtectedRoute><SuppliersPage /></ProtectedRoute>} />
        <Route path="/content" element={<ProtectedRoute><ContentPage /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><UsersAdminPage /></ProtectedRoute>} />
        <Route path="/create-trip" element={<ProtectedRoute><CreateTripPage /></ProtectedRoute>} />
        <Route path="/edit-trip/:id" element={<ProtectedRoute><CreateTripPage /></ProtectedRoute>} />
        <Route path="/create-options" element={<ProtectedRoute><CreateOptionsPage /></ProtectedRoute>} />
        <Route path="/create-destination" element={<ProtectedRoute><CreateDestinationPage /></ProtectedRoute>} />
        <Route path="/create-tour" element={<ProtectedRoute><CreateTourPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  )
}
