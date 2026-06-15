import api from '../lib/api'

export const createBooking = async (data) => {
  const res = await api.post('/bookings', data)
  return res.data
}

export const getBookings = async (params) => {
  const res = await api.get('/bookings', { params })
  return res.data
}

export const getBooking = async (id) => {
  const res = await api.get(`/bookings/${id}`)
  return res.data
}

export const updateBookingStatus = async (id, status) => {
  const res = await api.put(`/bookings/${id}/status`, { status })
  return res.data
}

export const deleteBooking = async (id) => {
  await api.delete(`/bookings/${id}`)
}

export const addParticipant = async (bookingId, data) => {
  const res = await api.post(`/bookings/${bookingId}/participants`, data)
  return res.data
}

export const getParticipants = async (bookingId) => {
  const res = await api.get(`/bookings/${bookingId}/participants`)
  return res.data
}

export const getInvoice = async (bookingId) => {
  const res = await api.get(`/bookings/${bookingId}/invoice`)
  return res.data
}
