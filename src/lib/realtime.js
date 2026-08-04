// Live updates from we_travel_service's SSE stream (see
// backend/we_travel_service/app/realtime/stream.py). This is the WeTravel admin
// app, so it always listens on we_travel_service directly rather than going
// through trip-service/tours_service.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/we-travel/api/v1"
// The stream is mounted at the service root, not under /api/v1.
const STREAM_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, "") + "/realtime/stream"

const RECONNECT_DELAY_MS = 3000

/**
 * Subscribes to live backend events. `onEvent` is called with
 * `{ event_id, event_type, source_service, occurred_at, data }` for every event.
 * Returns an unsubscribe function.
 */
export function subscribeRealtime(onEvent) {
  let source = null
  let closed = false
  let reconnectTimer = null
  let currentDelay = RECONNECT_DELAY_MS

  function connect() {
    if (closed) return
    source = new EventSource(STREAM_URL)
    
    source.onopen = () => {
      currentDelay = RECONNECT_DELAY_MS
    }

    source.onmessage = (e) => {
      currentDelay = RECONNECT_DELAY_MS
      try {
        const parsed = JSON.parse(e.data)
        onEvent(parsed)
      } catch {
        // Ignore malformed/keepalive frames.
      }
    }

    source.onerror = () => {
      source?.close()
      if (!closed) {
        reconnectTimer = setTimeout(connect, currentDelay)
        currentDelay = Math.min(currentDelay * 2, 60000)
      }
    }
  }

  connect()

  return () => {
    closed = true
    if (reconnectTimer) clearTimeout(reconnectTimer)
    source?.close()
  }
}
