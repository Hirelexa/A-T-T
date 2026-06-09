import { Routes, Route, useLocation } from "react-router-dom"
import { AnimatePresence } from "framer-motion"
import HomePage from "./pages/HomePage"
import TripsPage from "./pages/TripsPage"
import TripDetailPage from "./pages/TripDetailPage"
import AboutPage from "./pages/AboutPage"
import ContactPage from "./pages/ContactPage"
import TravelServicesPage from "./pages/TravelServicesPage"
import SignUpPage from "./pages/SignUpPage"

export default function App() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/trips" element={<TripsPage />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/travel-services" element={<TravelServicesPage />} />
        <Route path="/signup" element={<SignUpPage />} />
      </Routes>
    </AnimatePresence>
  )
}
