import api from '../lib/api'

export const chat = async (data) => {
  const res = await api.post('/ai/chat', data)
  return res.data
}

export const getConversations = async () => {
  const res = await api.get('/ai/conversations')
  return res.data
}

export const getConversation = async (id) => {
  const res = await api.get(`/ai/conversations/${id}`)
  return res.data
}

export const addKnowledge = async (data) => {
  const res = await api.post('/ai/knowledge', data)
  return res.data
}

export const searchKnowledge = async (query) => {
  const res = await api.get('/ai/knowledge/search', { params: { q: query } })
  return res.data
}
