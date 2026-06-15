import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8000/api/v1'
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem("artch.access_token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Mappers (snake_case API → camelCase UI) ──────────────────────────────────

const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString() : '-'
const fmtCurrency = (n) => n ? `€${Number(n).toLocaleString()}` : '-'
const fmtRelative = (iso) => {
  if (!iso) return '-'
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}

export const mapContact = (c) => ({
  ...c,
  firstName: c.first_name,
  lastName: c.last_name,
  trips: c.trips_count ?? 0,
  amount: fmtCurrency(c.total_booked),
  lastBooked: fmtDate(c.last_booked_at),
  created: fmtDate(c.created_at),
})

export const mapOpportunity = (o) => ({
  ...o,
  email: o.email ?? o.contact?.email ?? '',
  lastActivity: fmtRelative(o.last_activity_at),
  created: fmtDate(o.created_at),
})

// ─── Contacts ────────────────────────────────────────────────────────────────

export const getContacts = async (params) => {
  const res = await api.get('/contacts', { params })
  return res.data.map(mapContact)
}

export const getContact = async (id) => {
  const res = await api.get(`/contacts/${id}`)
  return mapContact(res.data)
}

export const createContact = async (data) => {
  const res = await api.post('/contacts', data)
  return mapContact(res.data)
}

export const updateContact = async (id, data) => {
  const res = await api.put(`/contacts/${id}`, data)
  return mapContact(res.data)
}

export const deleteContact = async (id) => {
  await api.delete(`/contacts/${id}`)
}

export const getContactNotes = async (id) => {
  const res = await api.get(`/contacts/${id}/notes`)
  return res.data
}

export const addContactNote = async (id, data) => {
  const res = await api.post(`/contacts/${id}/notes`, data)
  return res.data
}

export const getContactTasks = async (id) => {
  const res = await api.get(`/contacts/${id}/tasks`)
  return res.data
}

export const addContactTask = async (id, data) => {
  const res = await api.post(`/contacts/${id}/tasks`, data)
  return res.data
}

export const getContactTimeline = async (id) => {
  const res = await api.get(`/contacts/${id}/timeline`)
  return res.data
}

// ─── Pipeline Stages ─────────────────────────────────────────────────────────

export const getPipelineStages = async () => {
  const res = await api.get('/pipeline-stages')
  return res.data
}

export const createPipelineStage = async (data) => {
  const res = await api.post('/pipeline-stages', data)
  return res.data
}

// ─── Opportunities ────────────────────────────────────────────────────────────

export const getOpportunities = async (params) => {
  const res = await api.get('/opportunities', { params })
  return res.data.map(mapOpportunity)
}

export const createOpportunity = async (data) => {
  const res = await api.post('/opportunities', data)
  return mapOpportunity(res.data)
}

export const updateOpportunity = async (id, data) => {
  const res = await api.put(`/opportunities/${id}`, data)
  return mapOpportunity(res.data)
}

export const deleteOpportunity = async (id) => {
  await api.delete(`/opportunities/${id}`)
}
