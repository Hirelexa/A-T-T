import api from '../lib/api'

export const register = async (data) => {
  const res = await api.post('/auth/register', data)
  return res.data
}

export const login = async (email, password) => {
  const res = await api.post('/auth/login', { email, password })
  return res.data
}

export const refreshToken = async (refresh_token) => {
  const res = await api.post('/auth/refresh', { refresh_token })
  return res.data
}

export const logout = async () => {
  const refresh_token = localStorage.getItem('refresh_token')
  if (refresh_token) await api.post('/auth/logout', { refresh_token })
}

export const getMe = async () => {
  const res = await api.get('/auth/me')
  return res.data
}
