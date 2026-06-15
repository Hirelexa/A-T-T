import api from '../lib/api'

export const createGuide = async (data) => {
  const res = await api.post('/guides', data)
  return res.data
}

export const getGuides = async (params) => {
  const res = await api.get('/guides', { params })
  return res.data
}

export const getGuideAssignments = async (guideId) => {
  const res = await api.get(`/guides/${guideId}/assignments`)
  return res.data
}

export const updateAssignment = async (assignmentId, data) => {
  const res = await api.put(`/guides/assignments/${assignmentId}`, data)
  return res.data
}
