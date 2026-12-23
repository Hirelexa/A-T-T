import { translateText } from "./translator"

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/we-travel/api/v1"

const storage = {
  getAccess:   () => localStorage.getItem("artch.access_token"),
  getRefresh:  () => localStorage.getItem("artch.refresh_token"),
  setTokens:   ({ access_token, refresh_token }) => {
    localStorage.setItem("artch.access_token", access_token)
    if (refresh_token) localStorage.setItem("artch.refresh_token", refresh_token)
  },
  clear: () => {
    localStorage.removeItem("artch.access_token")
    localStorage.removeItem("artch.refresh_token")
    localStorage.removeItem("artch.user")
  },
  getUser:  () => { try { return JSON.parse(localStorage.getItem("artch.user") || "null") } catch { return null } },
  saveUser: (u) => localStorage.setItem("artch.user", JSON.stringify(u)),
}

export const isAdmin = () => storage.getUser()?.role === "admin"

// Admin Portal permission levels (client feedback 26/11): role "admin" is the
// Master User, "staff" (and the legacy "manager") the Staff User. Customers,
// guides and suppliers have no access to the admin panel. isAdmin() above
// means Master User.
export const STAFF_ROLES = ["admin", "manager", "staff"]
export const isStaffRole = (role) => STAFF_ROLES.includes(String(role || "").toLowerCase())
export const isMasterRole = (role) => String(role || "").toLowerCase() === "admin"
export const isStaff = () => isStaffRole(storage.getUser()?.role)
export const isMaster = isAdmin

let refreshPromise = null

// One refresh of the 30-minute access token for every API client, shared by
// concurrent requests. When the refresh itself fails the session is over:
// back to the login page, returning here afterwards.
function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: storage.getRefresh() }),
    })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => { storage.setTokens(data) })
      .catch(() => {
        storage.clear()
        const dest = window.location.pathname + window.location.search
        if (dest !== "/" && dest !== "/signup") {
          localStorage.setItem("artch.redirect", dest)
        }
        window.location.href = "/"
      })
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

// QA 12/12 #2: fetch with the staff token, refreshed and retried once on a
// 401. Only request() did this; the Tours, trip-service and Brevo clients sent
// the expired token, so e.g. "Upload image" in Make Your Own Trip failed
// ("Image upload failed") once the admin had been editing for 30 minutes,
// while saving still worked.
async function fetchWithAuth(url, options = {}, headers = {}, { refresh = true } = {}) {
  const token = storage.getAccess()
  if (token) headers["Authorization"] = `Bearer ${token}`
  let res = await fetch(url, { ...options, headers })
  if (res.status === 401 && refresh && storage.getRefresh()) {
    await refreshAccessToken()
    const fresh = storage.getAccess()
    if (fresh) {
      headers["Authorization"] = `Bearer ${fresh}`
      res = await fetch(url, { ...options, headers })
    }
  }
  return res
}

async function request(path, options = {}) {
  const headers = { ...options.headers }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json"
  }

  const lang = localStorage.getItem("app_lang") || "en"
  let urlPath = path
  if (lang && !urlPath.includes("lang=")) {
    const separator = urlPath.includes("?") ? "&" : "?"
    urlPath = `${urlPath}${separator}lang=${lang}`
  }

  return fetchWithAuth(`${BASE}${urlPath}`, options, headers, { refresh: !path.startsWith("/auth/") })
}

async function json(path, options = {}) {
  const res = await request(path, options)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    let message = err.detail || err.message || "Request failed"
    if (Array.isArray(message)) {
      message = message
        .map(e => {
          if (typeof e === 'object' && e !== null) {
            const loc = Array.isArray(e.loc) ? e.loc.filter(l => l !== 'body').join('.') : e.loc
            return e.msg ? `${loc ? loc + ': ' : ''}${e.msg}` : JSON.stringify(e)
          }
          return String(e)
        })
        .join('; ')
    } else if (typeof message === 'object' && message !== null) {
      message = JSON.stringify(message)
    }
    const error = new Error(message)
    // Callers can tell "not there (yet)" (404) apart from real failures.
    error.status = res.status
    throw error
  }
  if (res.status === 204) return null
  return res.json()
}

// ── Auth ────────────────────────────────────────────────
export const authApi = {
  register: (data) => json("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login:    (data) => json("/auth/login",    { method: "POST", body: JSON.stringify(data) }),
  me:       ()     => json("/auth/me"),
  logout: () => {
    const refresh_token = storage.getRefresh()
    storage.clear()
    return request("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refresh_token || "" }),
    }).catch(() => {})
  },
  forgotPassword: (email)              => json("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword:  (token, new_password) => json("/auth/reset-password",  { method: "POST", body: JSON.stringify({ token, new_password }) }),
  // Invitation from a Master User (public): who it is for, then set the password.
  inviteInfo:     (token)              => json("/auth/invite-info",    { method: "POST", body: JSON.stringify({ token }) }),
  acceptInvite:   (token, password)    => json("/auth/accept-invite",  { method: "POST", body: JSON.stringify({ token, password }) }),
  setTokens:  storage.setTokens,
  clearTokens: storage.clear,
  getUser:    storage.getUser,
  saveUser:   storage.saveUser,
}

// ── Trips ───────────────────────────────────────────────
export const tripsApi = {
  list:    (skip = 0, limit = 2000)  => json(`/trips?skip=${skip}&limit=${limit}`),
  get:     (id)                     => json(`/trips/${id}`),
  create:  (data)                   => json("/trips",              { method: "POST",   body: JSON.stringify(data) }),
  update:  (id, data)               => json(`/trips/${id}`,        { method: "PUT",    body: JSON.stringify(data) }),
  delete:  (id)                     => json(`/trips/${id}`,        { method: "DELETE" }),
  publish: (id)                     => json(`/trips/${id}/publish`,{ method: "POST" }),
  addPackage:      (id, data)            => json(`/trips/${id}/packages`,             { method: "POST",   body: JSON.stringify(data) }),
  updatePackage:   (id, packageId, data) => json(`/trips/${id}/packages/${packageId}`, { method: "PUT",    body: JSON.stringify(data) }),
  deletePackage:   (id, packageId)       => json(`/trips/${id}/packages/${packageId}`, { method: "DELETE" }),
  addTask:         (id, data) => json(`/trips/${id}/tasks`,     { method: "POST", body: JSON.stringify(data) }),
  updateTask:      (id, taskId, data) => json(`/trips/${id}/tasks/${taskId}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTask:      (id, taskId) => json(`/trips/${id}/tasks/${taskId}`, { method: "DELETE" }),
  // Platform tests 25/11: task drag & drop order (#2.1) and signed draft preview link (#1.5).
  listTasks:       (id) => json(`/trips/${id}/tasks`),
  reorderTasks:    (id, ids, stage = null) => json(`/trips/${id}/tasks/reorder`, { method: "PUT", body: JSON.stringify({ ids, ...(stage ? { stage } : {}) }) }),
  previewLink:     (id) => json(`/trips/${id}/preview-link`),
  listItinerary:   (id)                 => json(`/trips/${id}/itinerary`),
  addItineraryDay: (id, data)           => json(`/trips/${id}/itinerary`,            { method: "POST",   body: JSON.stringify(data) }),
  updateItineraryDay: (id, dayId, data) => json(`/trips/${id}/itinerary/${dayId}`,   { method: "PUT",    body: JSON.stringify(data) }),
  deleteItineraryDay: (id, dayId)       => json(`/trips/${id}/itinerary/${dayId}`,   { method: "DELETE" }),
  // Every day id of the trip in the new order (drag & drop / ↑↓ in the wizard).
  reorderItinerary: (id, ids)           => json(`/trips/${id}/itinerary/reorder`,    { method: "PUT",    body: JSON.stringify({ ids }) }),
  listCategories:  ()                   => json("/trips/categories"),
  // tourId = ONE departure of the trip (a trip has many; each booking belongs to one).
  // Omit it for the trip-wide totals across every departure.
  getSummary:      (id, tourId)  => json(`/trips/${id}/summary${tourId ? `?tour_id=${encodeURIComponent(tourId)}` : ""}`),
  getBookings:     (id, status, tourId) => {
    const q = [status ? `status=${encodeURIComponent(status)}` : "", tourId ? `tour_id=${encodeURIComponent(tourId)}` : ""].filter(Boolean).join("&")
    return json(`/trips/${id}/bookings${q ? `?${q}` : ""}`)
  },
  getParticipants: (id, search, tourId) => {
    const q = [search ? `search=${encodeURIComponent(search)}` : "", tourId ? `tour_id=${encodeURIComponent(tourId)}` : ""].filter(Boolean).join("&")
    return json(`/trips/${id}/participants${q ? `?${q}` : ""}`)
  },
  getTranslations: (id)          => json(`/trips/${id}/translations`),
  generateTranslations: (id)     => json(`/trips/${id}/translations`, { method: "POST" }),
}

// ── Make Your Own Trip (MOT) — standalone product, separate from /trips ──
export const motApi = {
  list:        ()          => json("/mot/admin/trips"),
  get:         (id)        => json(`/mot/admin/trips/${id}`),
  create:      (data)      => json("/mot/admin/trips",        { method: "POST",   body: JSON.stringify(data) }),
  update:      (id, data)  => json(`/mot/admin/trips/${id}`,  { method: "PUT",    body: JSON.stringify(data) }),
  remove:      (id)        => json(`/mot/admin/trips/${id}`,  { method: "DELETE" }),
  publish:     (id, on = true) => json(`/mot/admin/trips/${id}/publish?publish=${on}`, { method: "POST" }),
  putAddons:     (id, rows) => json(`/mot/admin/trips/${id}/addons`,     { method: "PUT", body: JSON.stringify(rows) }),
  putItinerary:  (id, rows) => json(`/mot/admin/trips/${id}/itinerary`,  { method: "PUT", body: JSON.stringify(rows) }),
  putHighlights: (id, rows) => json(`/mot/admin/trips/${id}/highlights`, { method: "PUT", body: JSON.stringify(rows) }),
  listBookings:  ({ page = 1, limit = 20, config_id } = {}) =>
    json(`/mot/admin/bookings?page=${page}&limit=${limit}${config_id ? `&config_id=${config_id}` : ""}`),
  getBooking:    (id)      => json(`/mot/admin/bookings/${id}`),
  markSchedulePaid: (bookingId, rowId) =>
    json(`/mot/admin/bookings/${bookingId}/schedule/${rowId}/mark-paid`, { method: "POST" }),
  chargeScheduleRow: (bookingId, rowId) =>
    json(`/mot/admin/bookings/${bookingId}/schedule/${rowId}/charge`, { method: "POST" }),
  runAutoCharges: () => json(`/mot/admin/run-auto-charges`, { method: "POST" }),
  approveBooking: (id, note) =>
    json(`/mot/admin/bookings/${id}/approve`, { method: "POST", body: JSON.stringify({ note: note || null }) }),
  declineBooking: (id, note) =>
    json(`/mot/admin/bookings/${id}/decline`, { method: "POST", body: JSON.stringify({ note: note || null }) }),
  searchFlights: (payload) =>
    json("/mot/public/flights/search", { method: "POST", body: JSON.stringify(payload) }),
  searchAirports: (q) =>
    json(`/mot/public/flights/airports?q=${encodeURIComponent(q || "")}&limit=20`),
}

// ── Flights (Servivuelo API) ────────────────────────────
export const flightApi = {
  searchServivuelo: (payload) =>
    json("/mot/public/flights/search", { method: "POST", body: JSON.stringify(payload) }),
  searchAirports: (q) =>
    json(`/mot/public/flights/airports?q=${encodeURIComponent(q || "")}&limit=20`),
}

// ── CRM ─────────────────────────────────────────────────
export const crmApi = {
  listContacts:        (skip = 0, limit = 200) => json(`/contacts?skip=${skip}&limit=${limit}`),
  getContact:          (id)      => json(`/contacts/${id}`),
  createContact:       (data)    => json("/contacts",              { method: "POST",   body: JSON.stringify(data) }),
  updateContact:       (id, data)=> json(`/contacts/${id}`,        { method: "PUT",    body: JSON.stringify(data) }),
  deleteContact:       (id)      => json(`/contacts/${id}`,        { method: "DELETE" }),
  convertLead:         (id)      => json(`/contacts/${id}/convert`,{ method: "POST" }),
  listNotes:           (id)      => json(`/contacts/${id}/notes`),
  addNote:             (id, body, opportunityId = null) => json(`/contacts/${id}/notes`, { method: "POST", body: JSON.stringify({ body, opportunity_id: opportunityId || undefined }) }),
  listTasks:           (id)      => json(`/contacts/${id}/tasks`),
  addTask:             (id, data)=> json(`/contacts/${id}/tasks`,  { method: "POST",   body: JSON.stringify(data) }),
  getTimeline:         (id)      => json(`/contacts/${id}/timeline`),
  listOpportunities:   (skip = 0, limit = 200) => json(`/opportunities?skip=${skip}&limit=${limit}`),
  createOpportunity:   (data)    => json("/opportunities",         { method: "POST",   body: JSON.stringify(data) }),
  updateOpportunity:   (id, data)=> json(`/opportunities/${id}`,   { method: "PUT",    body: JSON.stringify(data) }),
  deleteOpportunity:   (id)      => json(`/opportunities/${id}`,   { method: "DELETE" }),
  listPipelineStages:  ()        => json("/pipeline-stages"),
  createPipelineStage: (data)    => json("/pipeline-stages",         { method: "POST",   body: JSON.stringify(data) }),
  updatePipelineStage: (id, data)=> json(`/pipeline-stages/${id}`,   { method: "PUT",    body: JSON.stringify(data) }),
  deletePipelineStage: (id, moveTo = null) => json(`/pipeline-stages/${id}${moveTo ? `?move_to=${encodeURIComponent(moveTo)}` : ""}`, { method: "DELETE" }),
  reorderPipelineStages: (ids)   => json("/pipeline-stages/reorder", { method: "POST",   body: JSON.stringify({ ids }) }),
  // CRM (platform tests 25/11 §3.1–3.4)
  listStaffUsers:      ()        => json("/crm/staff-users"),
  getOpportunity:      (id)      => json(`/opportunities/${id}`),
  createOpportunityFromInquiry: (data) => json("/opportunities/from-inquiry", { method: "POST", body: JSON.stringify(data) }),
  listAllTasks:        (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
    return json(`/crm/tasks${q ? `?${q}` : ""}`)
  },
  taskSummary:         (today)   => json(`/crm/tasks/summary${today ? `?today=${today}` : ""}`),
  updateTask:          (id, data)=> json(`/crm/tasks/${id}`,        { method: "PATCH",  body: JSON.stringify(data) }),
  deleteTask:          (id)      => json(`/crm/tasks/${id}`,        { method: "DELETE" }),
  linkContactTrip:     (contactId, tripId, data = {}) => json(`/contacts/${contactId}/trips/${tripId}`, { method: "POST", body: JSON.stringify(data) }),
  listContactEmails:   (id, sync = false) => json(`/contacts/${id}/emails${sync ? "?sync=true" : ""}`),
  listOpportunityEmails: (id, sync = false) => json(`/opportunities/${id}/emails${sync ? "?sync=true" : ""}`),
  sendContactEmail:    (id, data)=> json(`/contacts/${id}/emails`,      { method: "POST", body: JSON.stringify(data) }),
  sendOpportunityEmail:(id, data)=> json(`/opportunities/${id}/emails`, { method: "POST", body: JSON.stringify(data) }),
  listOppTrips:        (opp_id)          => json(`/opportunities/${opp_id}/trips`),
  addOppTrip:          (opp_id, trip_id) => json(`/opportunities/${opp_id}/trips/${trip_id}`, { method: "POST" }),
  removeOppTrip:       (opp_id, trip_id) => json(`/opportunities/${opp_id}/trips/${trip_id}`, { method: "DELETE" }),
  listContactTrips:    (contact_id)      => json(`/contacts/${contact_id}/trips`),
  // Contact profile 23/12: relatives and past trips
  listRelatives:       (contact_id)      => json(`/contacts/${contact_id}/relatives`),
  addRelative:         (contact_id, data) => json(`/contacts/${contact_id}/relatives`, { method: "POST", body: JSON.stringify(data) }),
  updateRelative:      (contact_id, id, data) => json(`/contacts/${contact_id}/relatives/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteRelative:      (contact_id, id)  => json(`/contacts/${contact_id}/relatives/${id}`, { method: "DELETE" }),
  listPastTrips:       (contact_id)      => json(`/contacts/${contact_id}/past-trips`),
  addPastTrip:         (contact_id, data) => json(`/contacts/${contact_id}/past-trips`, { method: "POST", body: JSON.stringify(data) }),
  deletePastTrip:      (contact_id, id)  => json(`/contacts/${contact_id}/past-trips/${id}`, { method: "DELETE" }),
  listTripOpportunities: (trip_id)       => json(`/trips/${trip_id}/opportunities`),
  sendInquiryReply:    (email, subject, body) => json("/inquiries/reply", { method: "POST", body: JSON.stringify({ email, subject, body }) }),
}

// ── CRM Calendar (independent of Manage Dates / toursApi) ─────────────
export const crmCalendarApi = {
  list:  (skip = 0, limit = 500) => json(`/calendar-events?skip=${skip}&limit=${limit}`),
  create:(data) => json("/calendar-events",        { method: "POST",   body: JSON.stringify(data) }),
  delete:(id)   => json(`/calendar-events/${id}`,  { method: "DELETE" }),
}

// ── Payments ────────────────────────────────────────────
export const paymentsApi = {
  list:                 (skip = 0, limit = 200) => json(`/payments?skip=${skip}&limit=${limit}`),
  get:                  (id)        => json(`/payments/${id}`),
  details:              (id)        => json(`/payments/${id}/details`),
  createManual:         (data)      => json("/payments/manual", { method: "POST", body: JSON.stringify(data) }),
  refund:               (data)      => json("/payments/stripe/refund",         { method: "POST", body: JSON.stringify(data) }),
  paypalRefund:         (data)      => json("/payments/paypal/refund",         { method: "POST", body: JSON.stringify(data) }),
  downloadInvoice:      (bookingId) => request(`/payments/invoices/${bookingId}/pdf`),
  stripeCreateIntent:   (data)      => json("/payments/stripe/create-intent",  { method: "POST", body: JSON.stringify(data) }),
  paypalCreateOrder:    (data)      => json("/payments/paypal/create-order",   { method: "POST", body: JSON.stringify(data) }),
  paypalCapture:        (data)      => json("/payments/paypal/capture",        { method: "POST", body: JSON.stringify(data) }),
  validateDiscount:     (code, tripId) => json("/payments/discounts/validate", { method: "POST", body: JSON.stringify({ code, trip_id: tripId }) }),
  listDiscounts:        (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return json(`/payments/discounts${q ? `?${q}` : ""}`)
  },
  listGlobalDiscounts:  ()          => json("/payments/discounts?global_only=true"),
  listTripDiscounts:    (tripId)    => json(`/payments/discounts?trip_id=${tripId}`),
  createDiscount:       (data)      => json("/payments/discounts",             { method: "POST", body: JSON.stringify(data) }),
  updateDiscount:       (id, data)  => json(`/payments/discounts/${id}`,       { method: "PUT",  body: JSON.stringify(data) }),
  deleteDiscount:       (id)        => json(`/payments/discounts/${id}`,       { method: "DELETE" }),
  // Admin Endpoints
  getBalance:           ()          => json("/payments/admin/balance"),
  listBusinessPayments: (skip = 0, limit = 200) => json(`/payments/admin/business-payments?skip=${skip}&limit=${limit}`),
  // Payment methods administration (Master user): switches + bank-transfer details.
  getPaymentMethods:    ()          => json("/payments/admin/payment-methods"),
  savePaymentMethods:   (data)      => json("/payments/admin/payment-methods", { method: "PUT", body: JSON.stringify(data) }),
  // Personalized Payment Links
  listLinks:            (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return json(`/payments/links${q ? `?${q}` : ""}`)
  },
  createLink:           (data)      => json("/payments/links", { method: "POST", body: JSON.stringify(data) }),
  getLink:              (id)        => json(`/payments/links/${id}`),
  cancelLink:           (id)        => json(`/payments/links/${id}/cancel`, { method: "POST" }),
}

// ── Bookings ────────────────────────────────────────────
export const bookingsApi = {
  list:            (skip = 0, limit = 200) => json(`/bookings?skip=${skip}&limit=${limit}`),
  get:             (id)          => json(`/bookings/${id}`),
  create:          (data)        => json("/bookings",            { method: "POST", body: JSON.stringify(data) }),
  updateStatus:    (id, status)  => json(`/bookings/${id}/status`,{ method: "PUT",  body: JSON.stringify({ status }) }),
  addParticipant:  (id, data)    => json(`/bookings/${id}/participants`, { method: "POST", body: JSON.stringify(data) }),
  listParticipants:(id)          => json(`/bookings/${id}/participants`),
  getInvoice:      (id)          => json(`/bookings/${id}/invoice`),
}

// ── Tours ────────────────────────────────────────────────
export const toursApi = {
  list:  (skip = 0, limit = 2000, tripId = null) => json(`/tours?skip=${skip}&limit=${limit}${tripId ? `&trip_id=${tripId}` : ""}`),
  get:   (id)       => json(`/tours/${id}`),
  create:(data)     => json("/tours",             { method: "POST",   body: JSON.stringify(data) }),
  update:(id, data) => json(`/tours/${id}`,        { method: "PUT",    body: JSON.stringify(data) }),
  delete:(id)       => json(`/tours/${id}`,        { method: "DELETE" }),
  assignGuide:      (tourId, guideId) => json(`/tours/${tourId}/assign-guide`, { method: "POST", body: JSON.stringify({ guide_id: guideId }) }),
  listDestinations: (skip = 0, limit = 1000) => json(`/tours/destinations?skip=${skip}&limit=${limit}`),
  createDestination:(data)   => json("/tours/destinations", { method: "POST", body: JSON.stringify(data) }),
  updateDestination:(id, data) => json(`/tours/destinations/${id}`, { method: "PUT",    body: JSON.stringify(data) }),
  deleteDestination:(id)      => json(`/tours/destinations/${id}`, { method: "DELETE" }),
}

// ── Resources (Inventory) ──────────────────────────────
export const resourcesApi = {
  list:  (tripId) => json(`/resources${tripId ? `?trip_id=${tripId}` : ""}`),
  get:   (id)       => json(`/resources/${id}`),
  create:(data)     => json("/resources",          { method: "POST", body: JSON.stringify(data) }),
  update:(id, data) => json(`/resources/${id}`,    { method: "PUT",  body: JSON.stringify(data) }),
  delete:(id)       => json(`/resources/${id}`,    { method: "DELETE" }),
}

// ── Site Stats (manual marketing numbers shown on the trips website) ────
export const siteStatsApi = {
  get:    ()     => json("/site-stats"),
  update: (data) => json("/site-stats", { method: "PUT", body: JSON.stringify(data) }),
}

// ── Site Reviews (Reviews section on the trips website) ──────────────
// Fields: id, author_name, location, trip_title, trip_slug, month, year,
// content, photo_url, rating (1-5|null), sort_order, is_active, created_at,
// source ('manual'|'google'). The public site only gets active ones; the admin
// passes includeInactive to also see hidden reviews.
export const siteReviewsApi = {
  list:    (opts = {})  => json(`/site-reviews${opts.includeInactive ? "?include_inactive=true" : ""}`),
  create:  (data)       => json("/site-reviews",              { method: "POST", body: JSON.stringify(data) }),
  update:  (id, data)   => json(`/site-reviews/${id}`,         { method: "PUT",  body: JSON.stringify(data) }),
  delete:  (id)         => json(`/site-reviews/${id}`,         { method: "DELETE" }),
  // body { reviews: [...] } → { created: n }
  bulk:    (reviews)    => json("/site-reviews/bulk",          { method: "POST", body: JSON.stringify({ reviews }) }),
  // ids in display order → { ok: true }
  reorder: (ids)        => json("/site-reviews/reorder",       { method: "PUT",  body: JSON.stringify({ ids }) }),
  // { configured: {business_profile, places}, active, reviews_listed, rating_only, rating, total, fetched_at, error }
  googleStatus: ()      => json("/site-reviews/google-status"),
}

// ── Leads (email-gated PDF downloads: trips catalogue / trip programme) ──
function leadsQuery(filters = {}) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(filters)) {
    if (v != null && v !== "") qs.set(k, String(v))
  }
  const str = qs.toString()
  return str ? `?${str}` : ""
}

export const leadsApi = {
  // filters: { kind, trip, q, date_from, date_to, page, limit } → { data, meta: { total, page, limit } }
  list:  (filters = {}) => json(`/leads${leadsQuery(filters)}`),
  // → { total, byKind: { catalogue, programme }, byTrip: [{ tripSlug, tripTitle, count, last }] }
  stats: ()             => json("/leads/stats"),
  // Same filters as list. Fetched with the auth header (it's an admin-only
  // endpoint, so a plain <a href> would 401) and returned as a Blob.
  exportCsv: async (filters = {}) => {
    const rest = Object.fromEntries(Object.entries(filters).filter(([k]) => k !== "page" && k !== "limit"))
    const res = await request(`/leads/export.csv${leadsQuery(rest)}`, { headers: { Accept: "text/csv" } })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }))
      throw new Error(typeof err.detail === "string" ? err.detail : "Export failed")
    }
    return res.blob()
  },
}

// ── Automatic email templates (transactional emails sent by the backend) ──
// The TEMPLATE language (en|es|fr) is sent as `template_lang`, which the
// backend reads in preference to `lang` — so it can never be confused with the
// admin UI language. (request() appends its own `lang=<UI language>` only when
// the path has no "lang=" substring; "template_lang=" matches that check, so in
// practice it is skipped here, and it would be harmless if it were added.)
function withTemplateLang(path, lang) {
  const code = String(lang || "en").toLowerCase()
  return `${path}${path.includes("?") ? "&" : "?"}template_lang=${encodeURIComponent(code)}`
}

export const emailTemplatesApi = {
  // → { data: [{ key, name, category, description, trigger, recipient, variables, builtinDesign, languages: { en: { customized, enabled, subject }, ... } }] }
  list:    ()                 => json("/email-templates"),
  // → { key, lang, subject, bodyHtml, defaultSubject, defaultBodyHtml, customized, enabled, variables, sampleData, builtinDesign }
  get:     (key, lang)        => json(withTemplateLang(`/email-templates/${encodeURIComponent(key)}`, lang)),
  // data { subject, bodyHtml, enabled } → same shape as get
  update:  (key, lang, data)  => json(withTemplateLang(`/email-templates/${encodeURIComponent(key)}`, lang), { method: "PUT", body: JSON.stringify(data) }),
  // reset to the built-in default → same shape as get
  reset:   (key, lang)        => json(withTemplateLang(`/email-templates/${encodeURIComponent(key)}`, lang), { method: "DELETE" }),
  // data { subject?, bodyHtml? } → { subject, html, source } (full branded HTML rendered with sample data;
  // source = "built-in"|"default"|"custom"|"draft"|"disabled"; send no draft to preview what is sent today)
  preview: (key, lang, data)  => json(withTemplateLang(`/email-templates/${encodeURIComponent(key)}/preview`, lang), { method: "POST", body: JSON.stringify(data || {}) }),
  // data { to, subject?, bodyHtml? } → { sent, detail }
  test:    (key, lang, data)  => json(withTemplateLang(`/email-templates/${encodeURIComponent(key)}/test`, lang), { method: "POST", body: JSON.stringify(data) }),
}

// ── Site settings (Database → Company & email settings) ──
// Admin-only key/value settings stored by we_travel. Keys and value shapes:
//   company       { name, legalName, phone, email, address, website, license }
//   notifications { teamEmails: ["info@artchitectours.com"] }
//   reminders     { paymentEnabled: false, departureEnabled: false }
//   reviews       { order: "newest" | "manual" }
// Errors carry `status` (404 = endpoint/key not available yet).
export const siteSettingsApi = {
  // → { key, value }
  get:    (key)        => json(`/settings/${encodeURIComponent(key)}`),
  // → { key, value }
  update: (key, value) => json(`/settings/${encodeURIComponent(key)}`, { method: "PUT", body: JSON.stringify({ value }) }),
  // → { data: [{ type: "payment"|"departure", bookingId, bookingRef, tripName, contactName, contactEmail, sendOn, dueDate, amount, currency, alreadySent }] }
  upcomingReminders: (days = 60) => json(`/settings/reminders/upcoming?days=${encodeURIComponent(days)}`),
}

// ── Participant task answers (private "My trip tasks" link per booking) ──
export const taskResponsesApi = {
  // → { stages: [...], tasks: [...], bookings: [{ bookingId, bookingRef, status, contactName, contactEmail, participants, link, stages, responses, progress }] }
  list:     (tripId, tourId)    => json(`/trips/${tripId}/task-responses${tourId ? `?tour_id=${encodeURIComponent(tourId)}` : ""}`),
  // → { sent, link }
  sendLink: (tripId, bookingId) => json(`/trips/${tripId}/bookings/${bookingId}/task-link/send`, { method: "POST" }),
}

// ── Analytics ───────────────────────────────────────────
export const analyticsApi = {
  dashboard: () => json("/analytics/dashboard"),
  revenue:   () => json("/analytics/revenue"),
  bookings:  () => json("/analytics/bookings"),
}

// ── Reports (client feedback 26/11): server-paged, staff only ──
// Each takes a filters object ({ skip, limit, sort, ... }); empty values are dropped.
export const reportsApi = {
  transactions: (filters = {}) => json(`/reports/transactions${leadsQuery(filters)}`),
  bookings:     (filters = {}) => json(`/reports/bookings${leadsQuery(filters)}`),
  travelers:    (filters = {}) => json(`/reports/travelers${leadsQuery(filters)}`),
  packages:     (filters = {}) => json(`/reports/packages${leadsQuery(filters)}`),
}

// ── Portal / Profile ────────────────────────────────────
export const portalApi = {
  // Profile
  getProfile:              ()            => json("/portal/profile"),
  updateProfile:           (data)        => json("/portal/profile",                        { method: "PUT",    body: JSON.stringify(data) }),
  changePassword:          (data)        => json("/portal/change-password",                { method: "POST",   body: JSON.stringify(data) }),

  // Bookings
  myBookings:              ()            => json("/portal/bookings"),
  getBooking:              (id)          => json(`/portal/bookings/${id}`),
  addParticipant:          (id, data)    => json(`/portal/bookings/${id}/participants`,   { method: "POST",   body: JSON.stringify(data) }),
  getInvoice:              (id)          => json(`/portal/invoices/${id}`),
  makePayment:             (data)        => json("/portal/payments",                      { method: "POST",   body: JSON.stringify(data) }),

  // Team Members
  getTeamMembers:          ()            => json("/portal/team-members"),
  addTeamMember:           (data)        => json("/portal/team-members",                   { method: "POST",   body: JSON.stringify(data) }),
  updateTeamMember:        (id, data)    => json(`/portal/team-members/${id}`,             { method: "PUT",    body: JSON.stringify(data) }),
  removeTeamMember:        (id)          => json(`/portal/team-members/${id}`,             { method: "DELETE" }),

  // Reviews
  getReviews:              ()            => json("/portal/reviews"),
  createReview:            (data)        => json("/portal/reviews",                        { method: "POST",   body: JSON.stringify(data) }),
  updateReview:            (id, data)    => json(`/portal/reviews/${id}`,                  { method: "PUT",    body: JSON.stringify(data) }),
  deleteReview:            (id)          => json(`/portal/reviews/${id}`,                  { method: "DELETE" }),
  replyToReview:           (id, reply)   => json(`/portal/reviews/${id}/reply`,            { method: "POST",   body: JSON.stringify({ reply }) }),
  featureReview:           (id)          => json(`/portal/reviews/${id}/feature`,          { method: "PUT" }),

  // References
  getReferencesReceived:   ()            => json("/portal/references/received"),
  getReferencesWritten:    ()            => json("/portal/references/written"),
  createReference:         (data)        => json("/portal/references",                     { method: "POST",   body: JSON.stringify(data) }),
  updateReference:         (id, data)    => json(`/portal/references/${id}`,               { method: "PUT",    body: JSON.stringify(data) }),
  deleteReference:         (id)          => json(`/portal/references/${id}`,               { method: "DELETE" }),

  // Payment Methods
  getPaymentMethods:       ()            => json("/portal/payment-methods"),
  addPaymentMethod:        (data)        => json("/portal/payment-methods",                { method: "POST",   body: JSON.stringify(data) }),
  deletePaymentMethod:     (id)          => json(`/portal/payment-methods/${id}`,          { method: "DELETE" }),
  setDefaultPayment:       (id)          => json(`/portal/payment-methods/${id}/default`,  { method: "PUT" }),

  // Discounts
  getDiscounts:            ()            => json("/portal/discounts"),
  getDiscount:             (id)          => json(`/portal/discounts/${id}`),
  createDiscount:          (data)        => json("/portal/discounts",                      { method: "POST",   body: JSON.stringify(data) }),
  deleteDiscount:          (id)          => json(`/portal/discounts/${id}`,                { method: "DELETE" }),

  // Partner Hub
  getPartnerHub:           ()            => json("/portal/partner-hub"),
  updatePartnerHub:        (data)        => json("/portal/partner-hub",                    { method: "PUT",    body: JSON.stringify(data) }),

  // Trust & Verification
  getTrustVerification:    ()            => json("/portal/trust-verification"),
  updateTrustVerification: (data)        => json("/portal/trust-verification",             { method: "PUT",    body: JSON.stringify(data) }),

  // Notification Settings
  getNotifications:        ()            => json("/portal/notifications"),
  updateNotifications:     (data)        => json("/portal/notifications",                  { method: "PUT",    body: JSON.stringify(data) }),

  // Widget Config
  getWidgetConfig:         ()            => json("/portal/widget-config"),
  updateWidgetConfig:      (data)        => json("/portal/widget-config",                  { method: "PUT",    body: JSON.stringify(data) }),
  regenerateWidgetApiKey:  ()            => json("/portal/widget-config/api-key",          { method: "POST" }),

  // CRM Email
  getCRMEmail:             ()            => json("/portal/crm-email"),
  updateCRMEmail:          (data)        => json("/portal/crm-email",                      { method: "PUT",    body: JSON.stringify(data) }),
  disconnectCRMEmail:      ()            => json("/portal/crm-email/disconnect",           { method: "DELETE" }),
  getCRMOAuthUrl:          (provider)    => json(`/portal/crm-email/oauth/${provider}`),
  syncCRMEmail:            ()            => json("/portal/crm-email/sync",                  { method: "POST" }),

  // User lookup (for references recipient)
  lookupUserByEmail:       (email)       => json(`/portal/users/search?email=${encodeURIComponent(email)}`),
}

// ── News Articles ──────────────────────────────────────────
export const newsApi = {
  list: (params = {}) => {
    const limit = params.limit ? `?limit=${params.limit}` : ""
    return toursJson(`/news${limit}`)
  },
  create: (data) => toursJson("/news", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => toursJson(`/news/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id) => toursJson(`/news/${id}`, { method: "DELETE" }),
}

// ── Reviews ────────────────────────────────────────────────
export const reviewsApi = {
  list: (params = {}) => {
    const limit = params.limit ? `?limit=${params.limit}` : ""
    return toursJson(`/reviews${limit}`)
  },
  create: (data) => toursJson("/reviews", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => toursJson(`/reviews/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id) => toursJson(`/reviews/${id}`, { method: "DELETE" }),
}

// ── Blog Posts ──────────────────────────────────────────────
export const blogPostsApi = {
  list: (params = {}) => {
    const limit = params.limit ? `?limit=${params.limit}` : ""
    return toursJson(`/blog-posts${limit}`)
  },
  create: (data) => toursJson("/blog-posts", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => toursJson(`/blog-posts/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id) => toursJson(`/blog-posts/${id}`, { method: "DELETE" }),
}

// ── Network ─────────────────────────────────────────────────
export const networkApi = {
  // Partner Directory
  listPartners:     (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null))).toString()
    return json(`/network/partners${qs ? `?${qs}` : ""}`)
  },
  getPartner:       (id)      => json(`/network/partners/${id}`),

  // Marketplace Posts
  listPosts:        (type)    => json(`/network/marketplace/posts${type ? `?type=${type}` : ""}`),
  createPost:       (data)    => json("/network/marketplace/posts",                   { method: "POST",   body: JSON.stringify(data) }),
  getPost:          (id)      => json(`/network/marketplace/posts/${id}`),
  deletePost:       (id)      => json(`/network/marketplace/posts/${id}`,             { method: "DELETE" }),
  connectViaPost:   (postId)  => json(`/network/marketplace/posts/${postId}/connect`, { method: "POST",   body: JSON.stringify({}) }),

  // Connection Requests
  getReceived:      ()        => json("/network/connections/received"),
  getSent:          ()        => json("/network/connections/sent"),
  sendConnection:   (data)    => json("/network/connections",                         { method: "POST",   body: JSON.stringify(data) }),
  acceptConnection: (id)      => json(`/network/connections/${id}/accept`,            { method: "PUT",    body: JSON.stringify({}) }),
  rejectConnection: (id)      => json(`/network/connections/${id}/reject`,            { method: "PUT",    body: JSON.stringify({}) }),
}

// ── Guides ───────────────────────────────────────────────
export const guidesApi = {
  create:              (data)      => json("/guides",                     { method: "POST", body: JSON.stringify(data) }),
  list:                (skip = 0, limit = 200) => json(`/guides?skip=${skip}&limit=${limit}`),
  getAssignments:      (guideId)   => json(`/guides/${guideId}/assignments`),
  updateAssignmentStatus: (assignmentId, status) => json(`/guides/assignments/${assignmentId}`, { method: "PUT", body: JSON.stringify({ status }) }),
}

// ── Suppliers ────────────────────────────────────────────
export const suppliersApi = {
  create:       (data)               => json("/suppliers",                     { method: "POST", body: JSON.stringify(data) }),
  list:         (skip = 0, limit = 200) => json(`/suppliers?skip=${skip}&limit=${limit}`),
  get:          (id)                 => json(`/suppliers/${id}`),
  addService:   (supplierId, data)   => json(`/suppliers/${supplierId}/services`, { method: "POST", body: JSON.stringify(data) }),
  listServices: (supplierId)         => json(`/suppliers/${supplierId}/services`),
}

// ── AI Assistant ─────────────────────────────────────────
export const aiApi = {
  chat:             (data)  => json("/ai/chat",        { method: "POST", body: JSON.stringify(data) }),
  listConversations:()      => json("/ai/conversations"),
  getConversation:  (id)    => json(`/ai/conversations/${id}`),
  addKnowledge:     (data)  => json("/ai/knowledge",    { method: "POST", body: JSON.stringify(data) }),
  searchKnowledge:  (q)     => json(`/ai/knowledge/search?q=${encodeURIComponent(q)}`),
}

// ── CMS (Pages + Blog Posts) ─────────────────────────────
export const contentApi = {
  createPost:  (data)       => json("/cms/posts",              { method: "POST", body: JSON.stringify(data) }),
  listPosts:   (skip = 0, limit = 200) => json(`/cms/posts?skip=${skip}&limit=${limit}`),
  getPost:     (slug)       => json(`/cms/posts/${slug}`),
  updatePost:  (slug, data) => json(`/cms/posts/${encodeURIComponent(slug)}`, { method: "PUT",  body: JSON.stringify(data) }),
  deletePost:  (slug)       => json(`/cms/posts/${encodeURIComponent(slug)}`, { method: "DELETE" }),
}
// ── CMS Pages (generic page/section content — Trips website) ────
export const cmsPagesApi = {
  listPages:     ()                          => json("/cms/pages"),
  getPage:       (slug, lang)                => json(`/cms/pages/${slug}${lang ? `?lang=${lang}` : ""}`),
  createPage:    (data)                      => json("/cms/pages", { method: "POST", body: JSON.stringify(data) }),
  updatePage:    (slug, data)                => json(`/cms/pages/${slug}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePage:    (slug)                      => json(`/cms/pages/${slug}`, { method: "DELETE" }),
  updateSection: (slug, sectionKey, data, lang) => json(`/cms/pages/${slug}/sections/${sectionKey}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  createItem:    (slug, sectionKey, data, lang) => json(`/cms/pages/${slug}/sections/${sectionKey}/items${lang ? `?lang=${lang}` : ""}`, { method: "POST", body: JSON.stringify(data) }),
  updateItem:    (slug, sectionKey, itemId, data, lang) => json(`/cms/pages/${slug}/sections/${sectionKey}/items/${itemId}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteItem:    (slug, sectionKey, itemId)  => json(`/cms/pages/${slug}/sections/${sectionKey}/items/${itemId}`, { method: "DELETE" }),
}

// ── SEO per page (client feedback 05/12, contract C5) ───
// Trips CMS page "seo", one section per site path: section_key "path:" + path
// (e.g. "path:/trips"). Per language: title = meta title, subtitle = meta
// description, image_url = social image, body = keywords; media_json
// {"noindex": bool} is language-independent. The key contains "/", so it is
// URL-encoded (the backend route takes the section key as a path parameter).
// SEO Management Phase 1 — per-page metadata of the Trips and Tours sites
// (backend table seo_pages; one row per site + path + language).
const seoQs = (params) => new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")).toString()
export const seoApi = {
  getPage:      (site, path)           => json(`/admin/seo/pages?${seoQs({ site, path })}`),
  list:         (params = {})          => json(`/admin/seo/pages/list?${seoQs(params)}`),
  save:         (data)                 => json(`/admin/seo/pages`, { method: "PUT", body: JSON.stringify(data) }),
  remove:       (site, path, locale)   => json(`/admin/seo/pages?${seoQs({ site, path, locale })}`, { method: "DELETE" }),
  translate:    (locale, fields)       => json(`/admin/seo/translate`, { method: "POST", body: JSON.stringify({ locale, fields }) }),
  getSettings:  ()                     => json(`/admin/seo/settings`),
  saveSettings: (value)                => json(`/admin/seo/settings`, { method: "PUT", body: JSON.stringify(value) }),
  // SEO Phase 2 — landing pages, redirects, image texts, overview, trip & tour SEO.
  landingOptions:   ()                 => json(`/admin/seo/landing/options`),
  landingList:      (params = {})      => json(`/admin/seo/landing?${seoQs(params)}`),
  landingCreate:    (data)             => json(`/admin/seo/landing`, { method: "POST", body: JSON.stringify(data) }),
  landingGet:       (id)               => json(`/admin/seo/landing/${encodeURIComponent(id)}`),
  landingUpdate:    (id, data)         => json(`/admin/seo/landing/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(data) }),
  landingStatus:    (id, status)       => json(`/admin/seo/landing/${encodeURIComponent(id)}/status`, { method: "POST", body: JSON.stringify({ status }) }),
  landingTranslate: (id, locale)       => json(`/admin/seo/landing/${encodeURIComponent(id)}/translate`, { method: "POST", body: JSON.stringify({ locale }) }),
  landingDelete:    (id)               => json(`/admin/seo/landing/${encodeURIComponent(id)}`, { method: "DELETE" }),
  redirects:        (params = {})      => json(`/admin/seo/redirects?${seoQs(params)}`),
  redirectSave:     (data, id)         => json(id ? `/admin/seo/redirects/${encodeURIComponent(id)}` : `/admin/seo/redirects`, { method: id ? "PUT" : "POST", body: JSON.stringify(data) }),
  redirectDelete:   (id)               => json(`/admin/seo/redirects/${encodeURIComponent(id)}`, { method: "DELETE" }),
  media:            (params = {})      => json(`/admin/seo/media?${seoQs(params)}`),
  mediaSave:        (data)             => json(`/admin/seo/media`, { method: "PUT", body: JSON.stringify(data) }),
  overview:         (site, refresh)    => json(`/admin/seo/overview?${seoQs({ site, refresh: refresh ? "true" : "" })}`),
  tripsTours:       (params = {})      => json(`/admin/seo/trips-tours?${seoQs(params)}`),
  // SEO Phases 4–6 — role & permissions, workflow, versions, previews, score, dashboard.
  me:               ()                 => json(`/admin/seo/me`),
  workflowSave:     (value)            => json(`/admin/seo/workflow`, { method: "PUT", body: JSON.stringify(value) }),
  landingAction:    (id, action, body) => json(`/admin/seo/landing/${encodeURIComponent(id)}/${action}`, { method: "POST", body: JSON.stringify(body || {}) }),
  versions:         (id)               => json(`/admin/seo/landing/${encodeURIComponent(id)}/versions`),
  versionDiff:      (id, n, against)   => json(`/admin/seo/landing/${encodeURIComponent(id)}/versions/${n}/diff${against ? `?against=${against}` : ""}`),
  rollback:         (id, version)      => json(`/admin/seo/landing/${encodeURIComponent(id)}/rollback`, { method: "POST", body: JSON.stringify({ version }) }),
  audit:            (params = {})      => json(`/admin/seo/audit?${seoQs(params)}`),
  preview:          (id, locale)       => json(`/admin/seo/landing/${encodeURIComponent(id)}/preview`, { method: "POST", body: JSON.stringify({ locale }) }),
  scorePreview:     (id, body)         => json(`/admin/seo/landing/${encodeURIComponent(id)}/score-preview`, { method: "POST", body: JSON.stringify(body) }),
  performance:      (id, locale)       => json(`/admin/seo/landing/${encodeURIComponent(id)}/performance-check`, { method: "POST", body: JSON.stringify({ locale }) }),
  roles:            ()                 => json(`/admin/seo/roles`),
  roleSave:         (data, key)        => json(key ? `/admin/seo/roles/${encodeURIComponent(key)}` : `/admin/seo/roles`, { method: key ? "PUT" : "POST", body: JSON.stringify(data) }),
  roleDelete:       (key)              => json(`/admin/seo/roles/${encodeURIComponent(key)}`, { method: "DELETE" }),
  roleUsers:        ()                 => json(`/admin/seo/roles/users`),
  roleAssign:       (userId, roleKey)  => json(`/admin/seo/roles/users/${encodeURIComponent(userId)}`, { method: "PUT", body: JSON.stringify({ role_key: roleKey || null }) }),
  dashboard:        (site)             => json(`/admin/seo/dashboard?${seoQs({ site })}`),
  analytics:        (site, refresh)    => json(`/admin/seo/analytics?${seoQs({ site, refresh: refresh ? "true" : "" })}`),
}

// Admin → SEO is open to Master Users and to Staff Users who hold an SEO role
// (Admin → SEO → Roles); the server decides (GET /admin/seo/me, 403 without a
// role). Asked once per signed-in user and page load, for the main menu.
let seoAccessCheck = { user: null, promise: null }
export function hasSeoAccess() {
  const user = storage.getUser()
  if (!user) return Promise.resolve(false)
  if (isAdmin()) return Promise.resolve(true)
  const key = String(user.id ?? user.email ?? "")
  if (seoAccessCheck.user !== key || !seoAccessCheck.promise) {
    const promise = seoApi.me()
      .then(me => (me?.permissions || []).length > 0)
      .catch(err => {
        // A 403 is the answer ("no SEO role"); anything else (offline, 5xx)
        // is asked again on the next page.
        if (!/no SEO role/i.test(String(err?.message || ""))) seoAccessCheck = { user: null, promise: null }
        return false
      })
    seoAccessCheck = { user: key, promise }
  }
  return seoAccessCheck.promise
}

// ── CMS Forms (dynamic form builder — Trips website) ────
export const tripsCmsFormsApi = {
  listForms:   (lang)                         => json(`/cms/forms${lang ? `?lang=${lang}` : ""}`),
  getForm:     (formKey, lang)                => json(`/cms/forms/${formKey}${lang ? `?lang=${lang}` : ""}`),
  updateForm:  (formKey, data, lang)          => json(`/cms/forms/${formKey}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  createField: (formKey, data, lang)          => json(`/cms/forms/${formKey}/fields${lang ? `?lang=${lang}` : ""}`, { method: "POST", body: JSON.stringify(data) }),
  updateField: (formKey, fieldId, data, lang) => json(`/cms/forms/${formKey}/fields/${fieldId}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteField: (formKey, fieldId)             => json(`/cms/forms/${formKey}/fields/${fieldId}`, { method: "DELETE" }),
}

// ── Itinerary Documents ─────────────────────────────────
export const itineraryDocsApi = {
  list:      (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ""))).toString()
    return json(`/itinerary-docs${qs ? `?${qs}` : ""}`)
  },
  get:       (id)          => json(`/itinerary-docs/${id}`),
  // Stored (source-language) texts, never machine-translated: the builder loads
  // and saves these whatever the admin UI language (lang=en also stops request()
  // from appending the UI language for backends without the translate flag).
  getSource: (id)          => json(`/itinerary-docs/${id}?translate=false&lang=en`),
  create:    (data)        => json("/itinerary-docs",            { method: "POST",   body: JSON.stringify(data) }),
  update:    (id, data)    => json(`/itinerary-docs/${id}`,      { method: "PUT",    body: JSON.stringify(data) }),
  delete:    (id)          => json(`/itinerary-docs/${id}`,      { method: "DELETE" }),
  duplicate: (id)          => json(`/itinerary-docs/${id}/duplicate`, { method: "POST" }),
  feedback:  (id, data)    => json(`/itinerary-docs/${id}/feedback`,  { method: "POST",   body: JSON.stringify(data) }),
  upload: async (file) => {
    const formData = new FormData()
    formData.append("file", file)
    const res = await request("/upload", { method: "POST", body: formData })
    if (!res.ok) {
      const err = await res.json().catch(() => null)
      const detail = err && (typeof err.detail === "string" ? err.detail : err.message)
      throw new Error(detail || (res.status === 413 ? "The file is too large." : `Upload failed (HTTP ${res.status}).`))
    }
    return res.json()
  },
  extractSite: (url) => json("/itinerary-docs/extract-site", { method: "POST", body: JSON.stringify({ url }) }),
}

// ── Library Blocks ──────────────────────────────────────
export const libraryBlocksApi = {
  list:      (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ""))).toString()
    return json(`/library-blocks${qs ? `?${qs}` : ""}`)
  },
  get:       (id)          => json(`/library-blocks/${id}`),
  // Untranslated block content (block editor, inserting a block into an itinerary).
  getSource: (id)          => json(`/library-blocks/${id}?translate=false&lang=en`),
  listSource: (params = {}) => {
    const qs = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== "")), translate: "false", lang: "en" }).toString()
    return json(`/library-blocks?${qs}`)
  },
  create:    (data)        => json("/library-blocks",           { method: "POST",   body: JSON.stringify(data) }),
  update:    (id, data)    => json(`/library-blocks/${id}`,     { method: "PUT",    body: JSON.stringify(data) }),
  delete:    (id)          => json(`/library-blocks/${id}`,     { method: "DELETE" }),
  duplicate: (id)          => json(`/library-blocks/${id}/duplicate`, { method: "POST" }),
}

// ── Media library (uploads index + website images) ─────
export const mediaApi = {
  limits:        ()            => json("/upload/limits"),
  list:          (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ""))).toString()
    return json(`/upload/media${qs ? `?${qs}` : ""}`)
  },
  websiteImages: (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ""))).toString()
    return json(`/upload/website-images${qs ? `?${qs}` : ""}`)
  },
}

// ── Users (admin) ───────────────────────────────────────
export const usersApi = {
  // Admin Portal users only (Master + Staff). params { skip, limit, search, envelope }:
  // envelope=true → { items, total, skip, limit }; otherwise a plain array.
  list:   (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== ""))).toString()
    return json(`/users${qs ? `?${qs}` : ""}`)
  },
  get:    (id)        => json(`/users/${id}`),
  create: (data)      => json("/users",       { method: "POST",   body: JSON.stringify(data) }),
  update: (id, data)  => json(`/users/${id}`, { method: "PUT",    body: JSON.stringify(data) }),
  delete: (id)        => json(`/users/${id}`, { method: "DELETE" }),
  // Master only. data { email, role: "admin"|"staff", first_name?, last_name?, phone?, job_title? }
  // → { user, email_sent, invite_link (only when the email wasn't sent), expires_at }
  invite:       (data) => json("/users/invite",      { method: "POST", body: JSON.stringify(data) }),
  resendInvite: (id)   => json(`/users/${id}/invite`, { method: "POST" }),
  // Logged-in user's own UI preferences ({ dashboard, contactsColumns, ... }).
  // saveMyPreferences merges by top-level key (null removes a key) and returns the full object.
  getMyPreferences:  ()      => json("/users/me/preferences"),
  saveMyPreferences: (patch) => json("/users/me/preferences", { method: "PUT", body: JSON.stringify(patch) }),
}

const TOURS_SERVICE_BASE = import.meta.env.VITE_TOURS_API_BASE_URL || "http://localhost:8000/tours/api"

async function toursRequest(path, options = {}) {
  const headers = { ...options.headers }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json"
  }

  const lang = localStorage.getItem("app_lang") || "en"
  let urlPath = path
  if (!urlPath.includes("lang=")) {
    const separator = urlPath.includes("?") ? "&" : "?"
    urlPath = `${urlPath}${separator}lang=${lang}`
  }

  return fetchWithAuth(`${TOURS_SERVICE_BASE}${urlPath}`, options, headers)
}

async function toursJson(path, options = {}) {
  const res = await toursRequest(path, options)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || "Request failed")
  }
  if (res.status === 204) return null
  return res.json()
}

export const packagesApi = {
  list:   ()          => toursJson("/tour-packages"),
  create: (data)      => toursJson("/tour-packages",              { method: "POST", body: JSON.stringify(data) }),
  update: (id, data)  => toursJson(`/tour-packages/${id}`,        { method: "PUT",  body: JSON.stringify(data) }),
  delete: (id)        => toursJson(`/tour-packages/${id}`,        { method: "DELETE" }),
}

export const testimonialsApi = {
  list:   (tag)       => toursJson(`/testimonials${tag ? `?tag=${tag}` : ""}`),
  create: (data)      => toursJson("/testimonials",               { method: "POST", body: JSON.stringify(data) }),
  update: (id, data)  => toursJson(`/testimonials/${id}`,         { method: "PUT",  body: JSON.stringify(data) }),
  delete: (id)        => toursJson(`/testimonials/${id}`,         { method: "DELETE" }),
}

// ── Trip service (artchitectours-grid-journey / "trips" site backend) ───
const TRIP_SERVICE_BASE = import.meta.env.VITE_TRIP_API_BASE_URL || "http://localhost:8000/api/v1/trip"

async function tripServiceRequest(path, options = {}) {
  const headers = { ...options.headers, "X-User-Roles": "admin" }
  headers["Content-Type"] = headers["Content-Type"] || "application/json"
  return fetchWithAuth(`${TRIP_SERVICE_BASE}${path}`, options, headers)
}

async function tripServiceJson(path, options = {}) {
  const res = await tripServiceRequest(path, options)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || "Request failed")
  }
  if (res.status === 204) return null
  return res.json()
}

// UUIDs identify trip-service records; tours_service inquiry ids are plain integers.
const isTripServiceId = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id))

function tripInquiryToInquiry(i) {
  let parsedDate = null
  let parsedPackageType = null
  let parsedDuration = null
  let parsedInterests = null

  if (i.message && i.message.includes("--- Inquiry Details ---")) {
    const lines = i.message.split("\n")
    for (const line of lines) {
      if (line.includes("Preferred date/dates:")) {
        parsedDate = line.split("Preferred date/dates:")[1].trim()
      } else if (line.includes("Package:")) {
        parsedPackageType = line.split("Package:")[1].trim()
      } else if (line.includes("Duration:")) {
        parsedDuration = line.split("Duration:")[1].trim()
      } else if (line.includes("Interests:")) {
        parsedInterests = line.split("Interests:")[1].trim()
      }
    }
  }

  return {
    id: i.id,
    formType: i.inquiryType,
    status: i.status,
    name: `${i.firstName} ${i.lastName}`.trim(),
    firstName: i.firstName,
    lastName: i.lastName,
    email: i.email,
    // Client feedback 23/11 §4: real columns first (city, preferredDate, …);
    // the message parsing above only covers enquiries saved before them.
    city: i.city || i.destination || null,
    country: i.country || null,
    phone: i.phone || null,
    language: i.language || null,
    subscribeNewsletter: i.subscribeNewsletter,
    date: i.preferredDate || parsedDate,
    packageType: i.packageType || parsedPackageType,
    groupSize: i.groupSize,
    duration: i.duration || parsedDuration,
    interests: i.interests || parsedInterests,
    message: i.message,
    // `source` routes replies to the right service; `origin` = which website/form.
    origin: i.source || null,
    source: "trip",
    createdAt: i.createdAt,
    brevoContactId: i.brevoContactId,
    formFields: i.formFields || null,
    // Form fields 01/12: every form field has its own trip.inquiries column.
    destination: i.destination || null,
    favoriteDestinations: i.favorite_destinations || null,
    addressStreet: i.addressStreet || null,
    addressNumber: i.addressNumber || null,
    addressFloor: i.addressFloor || null,
    postalCode: i.postalCode || null,
    province: i.province || null,
    dateOfBirth: i.dateOfBirth || null,
    nationality: i.nationality || null,
    passportNumber: i.passportNumber || null,
    vatNumber: i.vatNumber || null,
    company: i.company || null,
    profession: i.profession || null,
    privacyConsent: i.privacyConsent ?? null,
    privacyConsentAt: i.privacyConsentAt || null,
  }
}

export const inquiriesApi = {
  create: (data) => tripServiceJson("/inquiries", { method: "POST", body: JSON.stringify(data) }),
  list: async (status) => {
    const [toursRes, tripRes] = await Promise.all([
      toursJson(`/inquiries${status ? `?status=${status}` : ""}`).catch(() => ({ data: [] })),
      tripServiceJson("/inquiries").then(rows => rows.map(tripInquiryToInquiry)).catch(() => []),
    ])
    const tripFiltered = status ? tripRes.filter(i => i.status === status) : tripRes
    // tours_service rows carry the website/form in `source`; expose it as `origin` like trip rows.
    const toursRows = (toursRes?.data || []).map(r => ({ ...r, origin: r.origin ?? r.source ?? null }))
    const merged = [...toursRows, ...tripFiltered]
    merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return { data: merged }
  },
  // Inquiries linked to a given brevo Contact — used by the Contact detail view.
  byContact: async (contactId) => {
    const [toursRes, tripRes] = await Promise.all([
      toursJson(`/inquiries?contact_id=${contactId}`).catch(() => ({ data: [] })),
      tripServiceJson(`/inquiries?contact_id=${contactId}`).then(rows => rows.map(tripInquiryToInquiry)).catch(() => []),
    ])
    const merged = [...(toursRes?.data || []), ...tripRes]
    merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return merged
  },
  update: (id, data) => isTripServiceId(id)
    ? tripServiceJson(`/inquiries/${id}`, { method: "PUT", body: JSON.stringify(typeof data === "string" ? { status: data } : data) })
    : toursJson(`/inquiries/${id}?status=${typeof data === "string" ? data : data.status}`, { method: "PUT" }),
  delete: (id) => isTripServiceId(id)
    ? tripServiceJson(`/inquiries/${id}`, { method: "DELETE" })
    : toursJson(`/inquiries/${id}`, { method: "DELETE" }),
  // Client feedback 26/11 B3: short one-line preview of the web-form message for
  // the Inquiries list (legacy "--- Inquiry Details ---" blocks are left out).
  messagePreview: (message, max = 80) => {
    const full = String(message || "").trim()
    const own = full.split("--- Inquiry Details ---")[0].trim() || full
    const flat = own.replace(/\s+/g, " ")
    return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat
  },
  // Client feedback 26/11 B2: prefilled reply, branded Artchitectours (never "We Travel").
  // Sent to the customer, so it stays in English rather than the admin's UI language.
  replyDraft: (inquiry) => {
    const type = inquiry?.formType ? (INQUIRY_TYPE_LABELS[inquiry.formType] || inquiry.formType) : ""
    const name = inquiry?.name?.trim() || inquiry?.firstName || ""
    return {
      subject: `Re: Your inquiry to Artchitectours${type ? ` – ${type}` : ""}`,
      body: `Dear ${name || "traveller"},\n\nThank you for contacting Artchitectours about your request. \n\n`,
    }
  },
}

// Human labels for the tours_service form types (trip-service sends readable types already).
const INQUIRY_TYPE_LABELS = {
  "contact": "Contact",
  "tour-package": "Tour package",
  "tailor-made": "Tailor-made tour",
  "talk": "Architecture talk",
  "workshop": "Architecture workshop",
  "workshops": "Architecture workshop",
}

// Trips shown on the public trips site (artchitectours-grid-journey). These are
// we-travel's own "My Trips" records (tripsApi, /we-travel/api/v1/trips) tagged
// with tripType "trip" or "both" in trip_metadata — NOT trip-service's separate
// `trip.trips` table, which mirrors almost nothing and was the source of a bug
// where this list showed far fewer trips than actually exist.
function websiteTripMeta(t) {
  if (!t.trip_metadata) return {}
  try { return JSON.parse(t.trip_metadata) } catch { return {} }
}

// Wizard-authored list fields are sometimes plain strings and sometimes objects —
// { id, label } for highlights/included/notIncluded, { id, image, title, location,
// price } for hotels (or, from a past bug, objects with stray numeric-index keys
// from a string spread) — always reduce to a renderable string.
function toLabel(item) {
  if (typeof item === "string") return item
  if (item && typeof item === "object") return item.title || item.label || ""
  return ""
}

function toWebsiteTrip(t) {
  const meta = websiteTripMeta(t)
  const pkg = (t.packages || [])[0]
  return {
    id: t.id,
    slug: t.slug,
    title: t.title || t.destination || "Untitled",
    destination: t.destination || t.title || "Untitled",
    status: t.status,
    dates: t.start_date
      ? `${t.start_date.slice(0, 10)}${t.end_date ? ` – ${t.end_date.slice(0, 10)}` : ""}`
      : null,
    duration: t.duration_days ? `${t.duration_days} days` : null,
    price: pkg ? `${pkg.currency || "USD"} ${pkg.price}` : null,
    participants: t.max_pax ? `Up to ${t.max_pax}` : null,
    intro: meta.about || t.description || "",
    highlights: (meta.highlights || []).map(toLabel).filter(Boolean),
    hotels: (meta.hotels || []).map(toLabel).filter(Boolean),
    included: (meta.includedItems || []).map(toLabel).filter(Boolean),
    notIncluded: (meta.notIncludedItems || []).map(toLabel).filter(Boolean),
  }
}

export const websiteTripsApi = {
  list: async (opts = {}) => {
    const rows = await tripsApi.list()
    return (Array.isArray(rows) ? rows : [])
      .filter(t => {
        const meta = websiteTripMeta(t)
        const tripType = meta.tripType
        if (!(!tripType || tripType === "trip" || tripType === "both")) return false
        if (opts.source && meta.source !== opts.source) return false
        return true
      })
      .map(toWebsiteTrip)
  },
  // Website trips with their photos (cover first, then the gallery in display
  // order) — for "Choose from trip photos" pickers in Content. URLs are the
  // stored full-size ones. → [{ id, slug, title, destination, status, photos: [{ url, caption }] }]
  listPhotos: async () => {
    const rows = await tripsApi.list()
    const out = []
    for (const t of Array.isArray(rows) ? rows : []) {
      const meta = websiteTripMeta(t)
      if (meta.tripType && meta.tripType !== "trip" && meta.tripType !== "both") continue
      const seen = new Set()
      const photos = []
      const add = (url, caption = "") => {
        const u = typeof url === "string" ? fixImageUrl(url.trim()) : ""
        if (!u || seen.has(u)) return
        seen.add(u)
        photos.push({ url: u, caption })
      }
      add(t.cover_image)
      for (const item of Array.isArray(meta.galleryItems) ? meta.galleryItems : []) {
        if (typeof item === "string") add(item)
        else if (item && typeof item === "object") add(item.url, item.caption || item.alt || "")
      }
      for (const url of Array.isArray(meta.gallery) ? meta.gallery : []) add(url)
      if (!photos.length) continue
      out.push({
        id: t.id,
        slug: t.slug,
        title: t.title || t.destination || "Untitled",
        destination: t.destination || "",
        status: t.status,
        photos,
      })
    }
    return out.sort((a, b) => String(a.title).localeCompare(String(b.title)))
  },
  get: (id) => tripsApi.get(id).then(toWebsiteTrip),
  delete: (id) => tripsApi.delete(id),
  // "Completed" has no dedicated backend enum value — the public site maps both
  // PAST and ARCHIVED trip status to the "Completed" label (we_travel_service
  // crud.py _PUBLIC_STATUS_MAP), so marking a trip complete sets status: "past".
  complete: (id) => tripsApi.update(id, { status: "past" }).then(toWebsiteTrip),
}

export const eventCategoriesApi = {
  list:   ()          => toursJson("/event-categories"),
  create: (data)      => toursJson("/event-categories",               { method: "POST", body: JSON.stringify(data) }),
  update: (id, data)  => toursJson(`/event-categories/${id}`,         { method: "PUT",  body: JSON.stringify(data) }),
  delete: (id)        => toursJson(`/event-categories/${id}`,         { method: "DELETE" }),
}

export const eventOffersApi = {
  list:   ()          => toursJson("/event-offers"),
  create: (data)      => toursJson("/event-offers",                   { method: "POST", body: JSON.stringify(data) }),
  update: (id, data)  => toursJson(`/event-offers/${id}`,             { method: "PUT",  body: JSON.stringify(data) }),
  delete: (id)        => toursJson(`/event-offers/${id}`,             { method: "DELETE" }),
}

export const eventProcessStepsApi = {
  list:   ()          => toursJson("/event-process-steps"),
  create: (data)      => toursJson("/event-process-steps",            { method: "POST", body: JSON.stringify(data) }),
  update: (id, data)  => toursJson(`/event-process-steps/${id}`,      { method: "PUT",  body: JSON.stringify(data) }),
  delete: (id)        => toursJson(`/event-process-steps/${id}`,      { method: "DELETE" }),
}

export const statsApi = {
  get:    ()     => toursJson("/stats"),
  update: (data) => toursJson("/stats", { method: "PUT", body: JSON.stringify(data) }),
}

export const pageGalleriesApi = {
  list:   ()          => toursJson("/page-galleries"),
  get:    (slug)      => toursJson(`/page-galleries/${slug}`),
  update: (slug, data)=> toursJson(`/page-galleries/${slug}`, { method: "PUT", body: JSON.stringify(data) }),
}

// ── CMS Pages (generic page/section content — Tours website) ────
export const toursCmsPagesApi = {
  listPages:     ()                       => toursJson("/cms/pages"),
  getPage:       (slug, lang)             => toursJson(`/cms/pages/${slug}${lang ? `?lang=${lang}` : ""}`),
  updateSection: (slug, sectionKey, data, lang) => toursJson(`/cms/pages/${slug}/sections/${sectionKey}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  createItem:    (slug, sectionKey, data, lang) => toursJson(`/cms/pages/${slug}/sections/${sectionKey}/items${lang ? `?lang=${lang}` : ""}`, { method: "POST", body: JSON.stringify(data) }),
  updateItem:    (slug, sectionKey, itemId, data, lang) => toursJson(`/cms/pages/${slug}/sections/${sectionKey}/items/${itemId}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteItem:    (slug, sectionKey, itemId) => toursJson(`/cms/pages/${slug}/sections/${sectionKey}/items/${itemId}`, { method: "DELETE" }),
}

// ── CMS Forms (dynamic form builder — Tours website) ────
export const cmsFormsApi = {
  listForms:   (lang)                         => toursJson(`/cms/forms${lang ? `?lang=${lang}` : ""}`),
  getForm:     (formKey, lang)                => toursJson(`/cms/forms/${formKey}${lang ? `?lang=${lang}` : ""}`),
  updateForm:  (formKey, data, lang)          => toursJson(`/cms/forms/${formKey}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  createField: (formKey, data, lang)          => toursJson(`/cms/forms/${formKey}/fields${lang ? `?lang=${lang}` : ""}`, { method: "POST", body: JSON.stringify(data) }),
  updateField: (formKey, fieldId, data, lang) => toursJson(`/cms/forms/${formKey}/fields/${fieldId}${lang ? `?lang=${lang}` : ""}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteField: (formKey, fieldId)             => toursJson(`/cms/forms/${formKey}/fields/${fieldId}`, { method: "DELETE" }),
}

// ── Translations (Multi-Language Management) ─────────────────
export const translationsApi = {
  list: (lang, search, skip = 0, limit = 100) => {
    const params = new URLSearchParams()
    if (lang) params.set("lang", lang)
    if (search) params.set("search", search)
    params.set("skip", String(skip))
    params.set("limit", String(limit))
    return json(`/translations?${params.toString()}`)
  },
  update: (source_text, target_lang, translated_text) =>
    json("/translations", {
      method: "PUT",
      body: JSON.stringify({ source_text, target_lang, translated_text }),
    }),
  translate: async (text, target_lang) => {
    try {
      const translated = await translateText(text, target_lang)
      return { translated_text: translated, target_lang, source_text: text }
    } catch {
      return json("/translations/translate", {
        method: "POST",
        body: JSON.stringify({ text, target_lang }),
      }).catch(() => ({ translated_text: text, target_lang, source_text: text }))
    }
  },
}

export function fixImageUrl(url) {
  if (!url || typeof url !== 'string') return url
  if (url.startsWith("http://localhost:8000") || url.startsWith("http://127.0.0.1:8000")) {
    const origin = new URL(BASE).origin
    return url.replace(/^http:\/\/(localhost|127\.0\.0\.1):8000/, origin)
  }
  if (url.startsWith("/uploads/")) {
    const origin = new URL(BASE).origin
    return `${origin}${url}`
  }
  return url
}

// ── File upload ─────────────────────────────────────────
// QA 12/12 #2: a failed upload says why ("File too large (24.3 MB). Images can
// be at most 20 MB.", "Unsupported format (.heic)…", "session expired") instead
// of a bare "Image upload failed".
const NETWORK_UPLOAD_ERROR =
  "Could not reach the server. Check your connection and try again — if it keeps failing, the file may be too large."

async function uploadFailure(res) {
  const body = await res.json().catch(() => null)
  let detail = null
  if (body) {
    if (typeof body.detail === "string") detail = body.detail
    else if (body.fields && typeof body.fields === "object") detail = Object.values(body.fields).join("; ")
    else if (typeof body.message === "string") detail = body.message
  }
  if (detail) return detail
  if (res.status === 413) return "File too large for the server. Please use a smaller file."
  if (res.status === 415) return "Unsupported format. Upload a JPG, PNG, WebP or GIF image."
  if (res.status === 401 || res.status === 403) return "Your session has expired. Please log in again."
  return `Upload failed (HTTP ${res.status}).`
}

async function sendUpload(doRequest) {
  let res
  try {
    res = await doRequest()
  } catch {
    throw new Error(NETWORK_UPLOAD_ERROR)
  }
  if (!res.ok) throw new Error(await uploadFailure(res))
  const data = await res.json()
  if (data && data.url) data.url = fixImageUrl(data.url)
  return data
}

export const IMAGE_UPLOAD_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg", ".heic", ".heif"]
export const DEFAULT_MAX_IMAGE_MB = 20

/** Why this file can't be uploaded as an image, or null — checked before sending. */
export function imageFileProblem(file, maxMb = DEFAULT_MAX_IMAGE_MB) {
  if (!file) return "No file selected."
  const name = String(file.name || "").toLowerCase()
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : ""
  const isImage = IMAGE_UPLOAD_EXTENSIONS.includes(ext) || String(file.type || "").startsWith("image/")
  if (!isImage) {
    return `Unsupported format (${ext || file.type || "unknown"}). Upload a JPG, PNG, WebP, GIF, AVIF or SVG image.`
  }
  const sizeMb = (file.size || 0) / (1024 * 1024)
  if (sizeMb > maxMb) return `File too large (${sizeMb.toFixed(1)} MB). Images can be at most ${maxMb} MB.`
  if (!file.size) return "The file is empty. Choose the image again."
  return null
}

export const DEFAULT_MAX_VIDEO_MB = 100
export const VIDEO_UPLOAD_EXTENSIONS = [".mp4", ".mov", ".m4v", ".webm", ".ogv", ".ogg", ".avi", ".mkv", ".mpeg", ".mpg"]

/** Why this image or video can't be uploaded, or null (CMS uploads). */
export function mediaFileProblem(file, maxImageMb = DEFAULT_MAX_IMAGE_MB, maxVideoMb = DEFAULT_MAX_VIDEO_MB) {
  if (!file) return "No file selected."
  const name = String(file.name || "").toLowerCase()
  const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : ""
  const isVideo = VIDEO_UPLOAD_EXTENSIONS.includes(ext) || String(file.type || "").startsWith("video/")
  if (!isVideo) return imageFileProblem(file, maxImageMb)
  const sizeMb = (file.size || 0) / (1024 * 1024)
  if (sizeMb > maxVideoMb) return `File too large (${sizeMb.toFixed(1)} MB). Videos can be at most ${maxVideoMb} MB.`
  if (!file.size) return "The file is empty. Choose the video again."
  return null
}

// CMS uploads (Trips & Tours content pages, tours, destinations, catalogue…),
// stored by the Tours service. QA 12/12 (batch 2) #1: checked before sending —
// the same limits as the server — and every refusal says why.
export const uploadsApi = {
  upload: async (file) => {
    const problem = mediaFileProblem(file, await mediaUploadsApi.maxImageMb())
    if (problem) throw new Error(problem)
    const formData = new FormData()
    formData.append("file", file)
    return sendUpload(() => toursRequest("/uploads/image", { method: "POST", body: formData }))
  },
}

// The Admin's main uploader (we_travel /upload): type + size checks, iPhone
// HEIC converted, big photos downscaled, stored on Cloudinary when configured,
// listed in the media library. Make Your Own Trip images use it (QA 12/12 #2).
let imageLimitsPromise = null
export const mediaUploadsApi = {
  /** Max image size in MB from the server (/upload/limits), cached. */
  maxImageMb: () => {
    if (!imageLimitsPromise) {
      imageLimitsPromise = json("/upload/limits")
        .then(l => Number(l?.max_image_mb) || DEFAULT_MAX_IMAGE_MB)
        .catch(() => { imageLimitsPromise = null; return DEFAULT_MAX_IMAGE_MB })
    }
    return imageLimitsPromise
  },
  uploadImage: async (file) => {
    const problem = imageFileProblem(file, await mediaUploadsApi.maxImageMb())
    if (problem) throw new Error(problem)
    const formData = new FormData()
    formData.append("file", file)
    return sendUpload(() => request("/upload", { method: "POST", body: formData }))
  },
  /** Any allowed document (PDF…) — e.g. the insurance clauses PDF (QA 12/12 #3). */
  uploadFile: (file) => {
    const formData = new FormData()
    formData.append("file", file)
    return sendUpload(() => request("/upload", { method: "POST", body: formData }))
  },
}

// ── Brevo (marketing/CRM clone) service ──────────────────
const BREVO_BASE = import.meta.env.VITE_BREVO_API_BASE_URL || "http://localhost:8000/brevo/api/v1"

async function brevoRequest(path, options = {}) {
  const headers = { ...options.headers }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json"
  }
  return fetchWithAuth(`${BREVO_BASE}${path}`, options, headers)
}

async function brevoJson(path, options = {}) {
  const res = await brevoRequest(path, options)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || "Request failed")
  }
  if (res.status === 204) return null
  return res.json()
}

function toQuery(params = {}) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  ).toString()
  return qs ? `?${qs}` : ""
}

export const brevoApi = {
  contacts: {
    list:   (params = {}) => brevoJson(`/contacts${toQuery(params)}`),
    get:    (id)          => brevoJson(`/contacts/${id}`),
    create: (data)        => brevoJson("/contacts",     { method: "POST", body: JSON.stringify(data) }),
    update: (id, data)    => brevoJson(`/contacts/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id)          => brevoJson(`/contacts/${id}`, { method: "DELETE" }),
  },
  folders: {
    list:   ()     => brevoJson("/lists/folders"),
    create: (data) => brevoJson("/lists/folders", { method: "POST", body: JSON.stringify(data) }),
  },
  lists: {
    list:         (folderId) => brevoJson(`/lists${toQuery({ folder_id: folderId })}`),
    create:       (data)     => brevoJson("/lists",           { method: "POST", body: JSON.stringify(data) }),
    update:       (id, data) => brevoJson(`/lists/${id}`,     { method: "PUT",  body: JSON.stringify(data) }),
    delete:       (id)       => brevoJson(`/lists/${id}`,     { method: "DELETE" }),
    getContacts:  (id)       => brevoJson(`/lists/${id}/contacts`),
    addContact:   (id, contactId)    => brevoJson(`/lists/${id}/contacts`, { method: "POST", body: JSON.stringify({ contact_id: contactId }) }),
    removeContact:(id, contactId)    => brevoJson(`/lists/${id}/contacts/${contactId}`, { method: "DELETE" }),
  },
  attributes: {
    list:   ()     => brevoJson("/contacts/attributes"),
    create: (data) => brevoJson("/contacts/attributes",     { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => brevoJson(`/contacts/attributes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id)   => brevoJson(`/contacts/attributes/${id}`, { method: "DELETE" }),
  },
  segments: {
    list:        ()                    => brevoJson("/segments"),
    create:      (data)                => brevoJson("/segments", { method: "POST", body: JSON.stringify(data) }),
    getContacts: (id, campaignId)      => brevoJson(`/segments/${id}/contacts${toQuery({ campaign_id: campaignId })}`),
  },
  campaigns: {
    list:       ()        => brevoJson("/campaigns"),
    get:        (id)      => brevoJson(`/campaigns/${id}`),
    create:     (data)    => brevoJson("/campaigns",           { method: "POST", body: JSON.stringify(data) }),
    update:     (id, data)=> brevoJson(`/campaigns/${id}`,     { method: "PUT",  body: JSON.stringify(data) }),
    delete:     (id)      => brevoJson(`/campaigns/${id}`,     { method: "DELETE" }),
    send:       (id)      => brevoJson(`/campaigns/${id}/send`,{ method: "POST" }),
    report:     (id)      => brevoJson(`/campaigns/${id}/report`),
    recipients: (id)      => brevoJson(`/campaigns/${id}/recipients`),
  },
  templates: {
    list: ()     => brevoJson("/templates"),
    get:  (id)   => brevoJson(`/templates/${id}`),
  },
  forms: {
    list:   ()          => brevoJson("/forms"),
    create: (data)      => brevoJson("/forms",       { method: "POST", body: JSON.stringify(data) }),
    update: (id, data)  => brevoJson(`/forms/${id}`, { method: "PUT",  body: JSON.stringify(data) }),
    delete: (id)        => brevoJson(`/forms/${id}`, { method: "DELETE" }),
  },
  uploads: {
    upload: async (files) => {
      const formData = new FormData()
      for (const f of files) formData.append("files", f)
      const res = await brevoRequest("/uploads", { method: "POST", body: formData })
      if (!res.ok) throw new Error("Upload failed")
      return res.json()
    },
  },
  automations: {
    list:         ()          => brevoJson("/automations"),
    get:          (id)        => brevoJson(`/automations/${id}`),
    create:       (data)      => brevoJson("/automations",       { method: "POST", body: JSON.stringify(data) }),
    update:       (id, data)  => brevoJson(`/automations/${id}`, { method: "PUT",  body: JSON.stringify(data) }),
    delete:       (id)        => brevoJson(`/automations/${id}`, { method: "DELETE" }),
    logs:         (id)        => brevoJson(`/automations/${id}/logs`),
    allMessages:  ()          => brevoJson("/automations/messages"),
  },
  transactional: {
    email: {
      send:      (data)         => brevoJson("/transactional/email/send", { method: "POST", body: JSON.stringify(data) }),
      logs:      (sinceMinutes) => brevoJson(`/transactional/email/logs${toQuery({ since_minutes: sinceMinutes })}`),
      stats:     ()             => brevoJson("/transactional/email/stats"),
      templates: ()             => brevoJson("/transactional/email/templates"),
    },
    sms: {
      send:  (data)         => brevoJson("/transactional/sms/send", { method: "POST", body: JSON.stringify(data) }),
      logs:  (sinceMinutes) => brevoJson(`/transactional/sms/logs${toQuery({ since_minutes: sinceMinutes })}`),
      stats: ()             => brevoJson("/transactional/sms/stats"),
    },
  },
}

// ── Generic axios-style default export ──────────────────
export default {
  get: (path, opts = {}) => {
    let url = path
    if (opts.params) {
      const qs = new URLSearchParams(opts.params).toString()
      if (qs) url = `${path}?${qs}`
    }
    return json(url).then(data => ({ data }))
  },
  post:   (path, body)  => json(path, { method: 'POST',   body: JSON.stringify(body) }).then(data => ({ data })),
  put:    (path, body)  => json(path, { method: 'PUT',    body: JSON.stringify(body) }).then(data => ({ data })),
  delete: (path)        => json(path, { method: 'DELETE' }).then(data => ({ data })),
}
