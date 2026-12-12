import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { LanguageProvider } from './i18n'
import './index.css'
import { loadSiteOrigins } from './features/my-trips/utils/tripUtils'

// QA 12/12 #7: the trips website domain from the server's TRIPS_SITE_URL
// (used by "Trip URL" and "Open page" links) — fetched once, in the background.
loadSiteOrigins()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
)
