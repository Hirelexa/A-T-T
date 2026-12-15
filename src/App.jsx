import { Routes, Route, Navigate } from "react-router-dom"
import LoginPage from "./pages/LoginPage"
import ProtectedRoute from "./components/ProtectedRoute"

import DashboardPage from "./pages/DashboardPage"
import ItinerariesPage from "./pages/ItinerariesPage"
import LibraryPage from "./pages/LibraryPage"
import CRMPage from "./pages/CRMPage"
import BrevoPage from "./pages/BrevoPage"
import PaymentsPage from "./pages/PaymentsPage"
import ReportsPage from "./pages/ReportsPage"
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
import CataloguePage from "./pages/CataloguePage"
import MotPage from "./pages/MotPage"
import ManageTripPage from "./pages/ManageTripPage"
import ManageTourPage from "./pages/ManageTourPage"
import BookingDisplayPage from "./pages/BookingDisplayPage"
import NewsPage from "./pages/NewsPage"
import ReviewsPage from "./pages/ReviewsPage"
import BlogPostsPage from "./pages/BlogPostsPage"
import SharedItineraryPage from "./pages/SharedItineraryPage"
import LeadsPage from "./pages/LeadsPage"
import EmailTemplatesPage from "./pages/EmailTemplatesPage"
import SiteSettingsPage from "./pages/SiteSettingsPage"
import SeoManagementPage from "./pages/SeoManagementPage"
import AcceptInvitePage from "./pages/AcceptInvitePage"

export default function App() {
  return (
    <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/signup" element={<Navigate to="/" replace />} />
        {/* Public: set the password from a Master User's invitation */}
        <Route path="/accept-invite" element={<AcceptInvitePage />} />

        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/itineraries" element={<ProtectedRoute><ItinerariesPage embed={false} /></ProtectedRoute>} />
        <Route path="/itineraries/:tab" element={<ProtectedRoute><ItinerariesPage embed={false} /></ProtectedRoute>} />
        <Route path="/library/library" element={<Navigate to="/itineraries/library" replace />} />
        <Route path="/library/itineraries" element={<Navigate to="/itineraries" replace />} />
        <Route path="/library/archived" element={<Navigate to="/itineraries/archived" replace />} />
        <Route path="/library/opportunities" element={<Navigate to="/itineraries/opportunities" replace />} />
        <Route path="/library/:tab?" element={<Navigate to="/itineraries" replace />} />
        <Route path="/brevo/itineraries/library" element={<Navigate to="/itineraries/library" replace />} />
        <Route path="/brevo/itineraries/archived" element={<Navigate to="/itineraries/archived" replace />} />
        <Route path="/brevo/itineraries/opportunities" element={<Navigate to="/itineraries/opportunities" replace />} />
        <Route path="/brevo/itineraries/:tab?" element={<Navigate to="/itineraries" replace />} />
        <Route path="/i/editor/library/:id" element={<ProtectedRoute><LibraryPage embed={false} /></ProtectedRoute>} />
        <Route path="//i/editor/library/:id" element={<ProtectedRoute><LibraryPage embed={false} /></ProtectedRoute>} />
        <Route path="/i/editor/itenary/:id" element={<ProtectedRoute><ItinerariesPage embed={false} /></ProtectedRoute>} />
        <Route path="/i/editor/itinerary/:id" element={<ProtectedRoute><ItinerariesPage embed={false} /></ProtectedRoute>} />

        {/* Public Shareable Itinerary Presentation Routes */}
        <Route path="/i/:id" element={<SharedItineraryPage />} />
        <Route path="/i/share/:id" element={<SharedItineraryPage />} />
        <Route path="/itineraries/view/:id" element={<SharedItineraryPage />} />
        <Route path="/crm/news" element={<ProtectedRoute><NewsPage /></ProtectedRoute>} />
        <Route path="/crm/reviews" element={<ProtectedRoute><ReviewsPage /></ProtectedRoute>} />
        <Route path="/crm/blog-posts" element={<ProtectedRoute><BlogPostsPage /></ProtectedRoute>} />
        <Route path="/crm/:tab?" element={<ProtectedRoute><CRMPage /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
        <Route path="/reports/:tab?" element={<ProtectedRoute><ReportsPage /></ProtectedRoute>} />
        <Route path="/network/:tab?" element={<ProtectedRoute><NetworkPage /></ProtectedRoute>} />
        <Route path="/newsletters" element={<Navigate to="/brevo/marketing/templates" replace />} />
        <Route path="/newsletter" element={<Navigate to="/brevo/marketing/templates" replace />} />
        <Route path="/brevo/:section?/:tab?" element={<ProtectedRoute><BrevoPage /></ProtectedRoute>} />
        <Route path="/leads" element={<ProtectedRoute><LeadsPage /></ProtectedRoute>} />
        <Route path="/email-templates" element={<ProtectedRoute requireAdmin><EmailTemplatesPage /></ProtectedRoute>} />
        <Route path="/site-settings" element={<ProtectedRoute requireAdmin><SiteSettingsPage /></ProtectedRoute>} />
        {/* Staff Users too: the server allows an SEO role holder (Admin → SEO → Roles), the page shows its 403 to the others. */}
        <Route path="/seo/:tab?/:id?" element={<ProtectedRoute><SeoManagementPage /></ProtectedRoute>} />
        <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
        <Route path="/guides" element={<ProtectedRoute><GuidesPage /></ProtectedRoute>} />
        <Route path="/suppliers" element={<ProtectedRoute><SuppliersPage /></ProtectedRoute>} />
        <Route path="/content/:tab?" element={<ProtectedRoute><ContentPage /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute requireAdmin><UsersAdminPage /></ProtectedRoute>} />
        <Route path="/create-trip" element={<ProtectedRoute><CreateTripPage /></ProtectedRoute>} />
        <Route path="/edit-trip/:id" element={<ProtectedRoute><CreateTripPage /></ProtectedRoute>} />
        <Route path="/create-options" element={<ProtectedRoute><CreateOptionsPage /></ProtectedRoute>} />
        <Route path="/create-destination" element={<ProtectedRoute><CreateDestinationPage /></ProtectedRoute>} />
        <Route path="/create-tour" element={<ProtectedRoute><CreateTourPage /></ProtectedRoute>} />
        <Route path="/catalogue/:tab?" element={<ProtectedRoute><CataloguePage /></ProtectedRoute>} />
        <Route path="/mot" element={<ProtectedRoute><MotPage mode="list" /></ProtectedRoute>} />
        <Route path="/mot/new" element={<ProtectedRoute><MotPage mode="builder" /></ProtectedRoute>} />
        <Route path="/mot/:id" element={<ProtectedRoute><MotPage mode="builder" /></ProtectedRoute>} />
        <Route path="/manage-trip/:id/:tab?" element={<ProtectedRoute><ManageTripPage /></ProtectedRoute>} />
        <Route path="/manage-tour/:id/:tab?" element={<ProtectedRoute><ManageTourPage /></ProtectedRoute>} />
        <Route path="/booking-display" element={<ProtectedRoute><BookingDisplayPage /></ProtectedRoute>} />
        <Route path="/bookings-display" element={<ProtectedRoute><BookingDisplayPage /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  )
}
