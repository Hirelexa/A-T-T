import { create } from 'zustand'
import * as authService from '../services/auth.service'

const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('access_token'),

  login: async (email, password) => {
    const data = await authService.login(email, password)
    localStorage.setItem('access_token', data.access_token)
    if (data.refresh_token) localStorage.setItem('refresh_token', data.refresh_token)
    set({ user: data.user, isAuthenticated: true })
    return data
  },

  logout: async () => {
    try { await authService.logout() } catch {}
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    set({ user: null, isAuthenticated: false })
  },

  register: async (userData) => {
    return authService.register(userData)
  },

  fetchMe: async () => {
    const user = await authService.getMe()
    set({ user, isAuthenticated: true })
    return user
  },
}))

export default useAuthStore
