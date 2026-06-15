import api from '../lib/api'

export const createTour = async (data) => {
  const res = await api.post('/tours', data)
  return res.data
}

export const getTours = async (params) => {
  const res = await api.get('/tours', { params })
  return res.data
}

export const getTour = async (id) => {
  const res = await api.get(`/tours/${id}`)
  return res.data
}

export const updateTour = async (id, data) => {
  const res = await api.put(`/tours/${id}`, data)
  return res.data
}

export const assignGuide = async (tourId, data) => {
  const res = await api.post(`/tours/${tourId}/assign-guide`, data)
  return res.data
}

export const createDestination = async (data) => {
  const res = await api.post('/tours/destinations', data)
  return res.data
}

export const getDestinations = async (params) => {
  const res = await api.get('/tours/destinations', { params })
  return res.data
}
