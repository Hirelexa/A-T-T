import api from '../lib/api'

export const getMyBookings = async () => {
  const res = await api.get('/portal/bookings')
  return res.data
}

export const getMyBooking = async (id) => {
  const res = await api.get(`/portal/bookings/${id}`)
  return res.data
}

export const addParticipant = async (bookingId, data) => {
  const res = await api.post(`/portal/bookings/${bookingId}/participants`, data)
  return res.data
}

export const getInvoice = async (bookingId) => {
  const res = await api.get(`/portal/invoices/${bookingId}`)
  return res.data
}

export const getProfile = async () => {
  const res = await api.get('/portal/profile')
  return res.data
}

export const updateProfile = async (data) => {
  const res = await api.put('/portal/profile', data)
  return res.data
}

export const makePayment = async (data) => {
  const res = await api.post('/portal/payments', data)
  return res.data
}
