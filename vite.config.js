import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Pinned to 5175 (admin portal). trips uses 5173 and tours uses 5174 — see
// ATAT_backend .env CORS_ORIGINS / we_travel_service CORS allow-list.
// strictPort: true so a stray process on 5175 fails loudly instead of silently
// drifting to another port that the backend's CORS then blocks.
export default defineConfig({
  plugins: [react()],
  server: { port: 5175, strictPort: true },
})
