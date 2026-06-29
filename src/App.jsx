import { Routes, Route, Navigate } from "react-router-dom"
import HomePage from "./pages/HomePage"
import TripsPage from "./pages/TripsPage"
import TripDetailPage from "./pages/TripDetailPage"
import ContactPage from "./pages/ContactPage"
import CompanyPage from "./pages/CompanyPage"
import ClientsPage from "./pages/ClientsPage"
import BookingConditionsPage from "./pages/BookingConditionsPage"
import NewsletterPage from "./pages/NewsletterPage"
import UnicefPymasAmigasPage from "./pages/UnicefPymasAmigasPage"
import CO2FootprintPage from "./pages/CO2FootprintPage"
import TravelServicesPage from "./pages/TravelServicesPage"

import DashboardPage from "./pages/DashboardPage"
import ItinerariesPage from "./pages/ItinerariesPage"
import CRMPage from "./pages/CRMPage"
import PaymentsPage from "./pages/PaymentsPage"
import ReportsPage from "./pages/ReportsPage"
import InventoryPage from "./pages/InventoryPage"
import NetworkPage from "./pages/NetworkPage"
import AccountPage from "./pages/AccountPage"
import ComingSoonPage from "./pages/ComingSoonPage"
import NextDeparturesPage from "./pages/NextDeparturesPage"
import PassportPage from "./pages/PassportPage"
import EuropeanArchitecturePage from "./pages/EuropeanArchitecturePage"
import MediterraneanPage from "./pages/MediterraneanPage"
import AmericaPage from "./pages/AmericaPage"
import AsiaOceaniaPage from "./pages/AsiaOceaniaPage"
import AfricaMiddleEastPage from "./pages/AfricaMiddleEastPage"
import StudentTripsPage from "./pages/StudentTripsPage"
import ProfessionalsTripsPage from "./pages/ProfessionalsTripsPage"
import TailorMadePage from "./pages/TailorMadePage"
import CreateOptionsPage from "./pages/CreateOptionsPage"
import CreateTripPage from "./pages/CreateTripPage"
import FinlandAlvarAaltoPage from "./pages/FinlandAlvarAaltoPage"
import DutchArchitecturePage from "./pages/DutchArchitecturePage"
import FrenchArchitecturePage from "./pages/FrenchArchitecturePage"
import LondonOlympicsPage from "./pages/LondonOlympicsPage"
import BaselArchitecturePage from "./pages/BaselArchitecturePage"
import DanishSwedishPage from "./pages/DanishSwedishPage"
import FranceSwitzerlandLeCorbusierPage from "./pages/FranceSwitzerlandLeCorbusierPage"
import SwitzerlandPeterZumthorPage from "./pages/SwitzerlandPeterZumthorPage"
import GermanBauhausPage from "./pages/GermanBauhausPage"
import GlasgowEdinburghPage from "./pages/GlasgowEdinburghPage"
import SpanishArchitecturePage from "./pages/SpanishArchitecturePage"
import CulturalActivitiesSpainPage from "./pages/CulturalActivitiesSpainPage"
import PortugalAlvaroSizaPage from "./pages/PortugalAlvaroSizaPage"
import ItalianArchitecturePage from "./pages/ItalianArchitecturePage"
import GreekArchitecturePage from "./pages/GreekArchitecturePage"
import NewYorkArchitecturePage from "./pages/NewYorkArchitecturePage"
import BrazilOscarNiemeyerPage from "./pages/BrazilOscarNiemeyerPage"
import ChicagoArchitecturePage from "./pages/ChicagoArchitecturePage"
import ChileLandscapeArchitecturePage from "./pages/ChileLandscapeArchitecturePage"
import PeruArchitecturePage from "./pages/PeruArchitecturePage"
import MexicanArchitectureBarraganPage from "./pages/MexicanArchitectureBarraganPage"
import IndianArchitecturePage from "./pages/IndianArchitecturePage"
import JapaneseArchitecturePage from "./pages/JapaneseArchitecturePage"
import ChinaBeijingShanghaiPage from "./pages/ChinaBeijingShanghaiPage"
import DubaiAbuDhabiPage from "./pages/DubaiAbuDhabiPage"

export default function App() {
  return (
    <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<Navigate to="/" replace />} />
        <Route path="/trips" element={<TripsPage />} />
        <Route path="/trips/:id" element={<TripDetailPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/contact/company" element={<CompanyPage />} />
        <Route path="/contact/clients" element={<ClientsPage />} />
        <Route path="/contact/booking-conditions" element={<BookingConditionsPage />} />
        <Route path="/contact/newsletter" element={<NewsletterPage />} />
        <Route path="/csr/unicef-pymes-amigas" element={<UnicefPymasAmigasPage />} />
        <Route path="/csr/co2-footprint" element={<CO2FootprintPage />} />
        <Route path="/csr" element={<Navigate to="/csr/unicef-pymes-amigas" replace />} />
        <Route path="/travel-services" element={<TravelServicesPage />} />

        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/itineraries" element={<ItinerariesPage />} />
        <Route path="/crm" element={<CRMPage />} />
        <Route path="/payments" element={<PaymentsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/network" element={<NetworkPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/coming-soon" element={<ComingSoonPage />} />
        <Route path="/next-departures" element={<NextDeparturesPage />} />
        <Route path="/create-trip" element={<CreateTripPage />} />
        <Route path="/edit-trip/:id" element={<CreateTripPage />} />
        <Route path="/passport" element={<PassportPage />} />
        <Route path="/destinations/european" element={<EuropeanArchitecturePage />} />
        <Route path="/destinations/mediterranean" element={<MediterraneanPage />} />
        <Route path="/destinations/america" element={<AmericaPage />} />
        <Route path="/destinations/asia-oceania" element={<AsiaOceaniaPage />} />
        <Route path="/destinations/africa-middle-east" element={<AfricaMiddleEastPage />} />
        <Route path="/services/student-trips" element={<StudentTripsPage />} />
        <Route path="/services/professionals" element={<ProfessionalsTripsPage />} />
        <Route path="/services/tailor-made" element={<TailorMadePage />} />
        <Route path="/create-options" element={<CreateOptionsPage />} />
        <Route path="/destinations/finland-alvar-aalto" element={<FinlandAlvarAaltoPage />} />
        <Route path="/destinations/dutch-architecture" element={<DutchArchitecturePage />} />
        <Route path="/destinations/french-architecture" element={<FrenchArchitecturePage />} />
        <Route path="/destinations/london-olympics" element={<LondonOlympicsPage />} />
        <Route path="/destinations/basel-architecture" element={<BaselArchitecturePage />} />
        <Route path="/destinations/danish-swedish-architecture" element={<DanishSwedishPage />} />
        <Route path="/destinations/france-switzerland-le-corbusier" element={<FranceSwitzerlandLeCorbusierPage />} />
        <Route path="/destinations/switzerland-peter-zumthor" element={<SwitzerlandPeterZumthorPage />} />
        <Route path="/destinations/german-bauhaus" element={<GermanBauhausPage />} />
        <Route path="/destinations/glasgow-edinburgh" element={<GlasgowEdinburghPage />} />
        <Route path="/destinations/spanish-architecture" element={<SpanishArchitecturePage />} />
        <Route path="/destinations/cultural-activities-spain" element={<CulturalActivitiesSpainPage />} />
        <Route path="/destinations/portugal-alvaro-siza" element={<PortugalAlvaroSizaPage />} />
        <Route path="/destinations/italian-architecture" element={<ItalianArchitecturePage />} />
        <Route path="/destinations/greek-architecture" element={<GreekArchitecturePage />} />
        <Route path="/destinations/new-york-architecture" element={<NewYorkArchitecturePage />} />
        <Route path="/destinations/brazil-oscar-niemeyer" element={<BrazilOscarNiemeyerPage />} />
        <Route path="/destinations/chicago-architecture" element={<ChicagoArchitecturePage />} />
        <Route path="/destinations/chile-landscape-architecture" element={<ChileLandscapeArchitecturePage />} />
        <Route path="/destinations/architecture-of-peru" element={<PeruArchitecturePage />} />
        <Route path="/destinations/mexican-architecture-luis-barragan" element={<MexicanArchitectureBarraganPage />} />
        <Route path="/destinations/indian-architecture" element={<IndianArchitecturePage />} />
        <Route path="/destinations/japanese-architecture" element={<JapaneseArchitecturePage />} />
        <Route path="/destinations/china-beijing-shanghai" element={<ChinaBeijingShanghaiPage />} />
        <Route path="/destinations/dubai-abu-dhabi" element={<DubaiAbuDhabiPage />} />
      </Routes>
  )
}
