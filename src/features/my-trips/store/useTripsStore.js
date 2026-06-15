import { create } from 'zustand'

import { tripsApi } from '../../../lib/api'

let nextId = 36

const generateId = () => `TRP-${String(nextId++).padStart(3, '0')}`

const generateToastId = () => `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`

const useTripsStore = create((set, get) => ({
  /* ── Data ── */
  trips: [],

  /* ── Navigation ── */
  currentView: 'upcoming',

  /* ── Search / Filter / Sort ── */
  searchQuery: '',
  sortBy: 'date-created-latest',
  selectedTags: [],
  filterOwner: '',
  filterAvailability: '',

  /* ── View Mode ── */
  viewMode: 'list',

  /* ── Wizard ── */
  isWizardOpen: false,
  editingTripId: null,
  wizardStep: 1,
  wizardData: {},

  /* ── Preview ── */
  previewTripId: null,

  /* ── Toasts ── */
  toasts: [],

  /* ── Loading ── */
  isLoading: false,
  apiError: null,

  /* ─────────────────────────────────────────
     API INIT
  ───────────────────────────────────────── */
  initFromAPI: async () => {
    set({ isLoading: true })
    try {
      const data = await tripsApi.list()
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map(t => ({
          id: t.id,
          title: t.title || 'Untitled',
          destination: t.destination || '',
          status: t.status || 'draft',
          startDate: t.start_date ? t.start_date.slice(0, 10) : '',
          endDate: t.end_date ? t.end_date.slice(0, 10) : '',
          duration: t.duration_days || 0,
          price: 0,
          currency: 'USD',
          owner: '',
          tags: [],
          coverImage: t.cover_image || '',
          createdAt: t.created_at ? t.created_at.slice(0, 10) : '',
          participants: { current: 0, max: t.max_pax || 20 },
          description: t.description || '',
          category: t.category || '',
        }))
        set({ trips: mapped })
      }
    } catch {
      // keep mock data on error
    } finally {
      set({ isLoading: false })
    }
  },

  /* ─────────────────────────────────────────
     COMPUTED HELPERS
  ───────────────────────────────────────── */
  getCounts: () => {
    const { trips } = get()
    return {
      upcoming:    trips.filter(t => t.status === 'upcoming').length,
      past:        trips.filter(t => t.status === 'past').length,
      draft:       trips.filter(t => t.status === 'draft').length,
      deactivated: trips.filter(t => t.status === 'deactivated').length,
      archived:    trips.filter(t => t.status === 'archived').length,
    }
  },

  getFilteredTrips: () => {
    const { trips, currentView, searchQuery, sortBy, selectedTags } = get()
    let list = trips.filter(t => t.status === currentView)

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(t =>
        t.title?.toLowerCase().includes(q) ||
        t.destination?.toLowerCase().includes(q) ||
        t.id?.toLowerCase().includes(q) ||
        (t.owner || '').toLowerCase().includes(q) ||
        (t.tags || []).some(tag => tag.toLowerCase().includes(q))
      )
    }

    if (selectedTags.length > 0) {
      list = list.filter(t => selectedTags.some(tag => (t.tags || []).includes(tag)))
    }

    switch (sortBy) {
      case 'date-created-latest':  list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break
      case 'date-created-oldest':  list = [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); break
      case 'departure-earliest':   list = [...list].sort((a, b) => new Date(a.startDate) - new Date(b.startDate)); break
      case 'departure-latest':     list = [...list].sort((a, b) => new Date(b.startDate) - new Date(a.startDate)); break
      case 'name-asc':             list = [...list].sort((a, b) => (a.title||'').localeCompare(b.title||'')); break
      case 'name-desc':            list = [...list].sort((a, b) => (b.title||'').localeCompare(a.title||'')); break
      case 'price-low':            list = [...list].sort((a, b) => (a.price||0) - (b.price||0)); break
      case 'price-high':           list = [...list].sort((a, b) => (b.price||0) - (a.price||0)); break
      default: break
    }

    return list
  },

  getTripById: (id) => get().trips.find(t => t.id === id),

  getWizardTrip: () => {
    const { editingTripId, wizardData, trips } = get()
    if (editingTripId) {
      const existing = trips.find(t => t.id === editingTripId)
      return { ...existing, ...wizardData }
    }
    return wizardData
  },

  /* ─────────────────────────────────────────
     NAVIGATION
  ───────────────────────────────────────── */
  setCurrentView: (view) => set({ currentView: view, searchQuery: '', selectedTags: [] }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setSortBy: (sort) => set({ sortBy: sort }),
  toggleTag: (tag) => set(s => ({
    selectedTags: s.selectedTags.includes(tag)
      ? s.selectedTags.filter(t => t !== tag)
      : [...s.selectedTags, tag],
  })),
  clearTags: () => set({ selectedTags: [] }),
  setViewMode: (mode) => set({ viewMode: mode }),

  /* ─────────────────────────────────────────
     WIZARD
  ───────────────────────────────────────── */
  openWizard: (tripId = null) => {
    const trip = tripId ? get().trips.find(t => t.id === tripId) : null
    set({
      isWizardOpen: true,
      editingTripId: tripId,
      wizardStep: 1,
      wizardData: trip ? { ...trip } : {
        title: '', destination: '', tripType: '', startDate: '', endDate: '',
        duration: 0, coverImage: '', gallery: [], visibility: 'public',
        groupSize: { min: 2, max: 20 }, price: 0, currency: 'EUR', owner: '',
        about: '', itinerary: [], cancellationCharges: '', includedItems: [],
        notIncludedItems: [], brochure: null, packages: [], addons: [],
        checkoutQuestions: [], eSignature: { enabled: false },
        settings: { welcomeMessage: '', discounts: [] }, tags: [],
      },
    })
  },

  closeWizard: () => set({ isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {} }),
  setWizardStep: (step) => set({ wizardStep: step }),
  updateWizardData: (data) => set(s => ({ wizardData: { ...s.wizardData, ...data } })),

  /* ─────────────────────────────────────────
     INTERNAL REFRESH
  ───────────────────────────────────────── */
  saveDraft: async () => {
    const { editingTripId, wizardData } = get()
    const now = new Date().toISOString().split('T')[0]
    const payload = {
      title: wizardData.title || 'Untitled',
      destination: wizardData.destination || '',
      description: wizardData.about || wizardData.description || '',
      duration_days: wizardData.duration || 0,
      start_date: wizardData.startDate || null,
      end_date: wizardData.endDate || null,
      cover_image: wizardData.coverImage || null,
      status: 'draft',
    }

    if (editingTripId) {
      tripsApi.update(editingTripId, payload).catch(() => {})
      set(s => ({
        trips: s.trips.map(t => t.id === editingTripId
          ? { ...t, ...wizardData, status: 'draft', lastSavedStep: s.wizardStep }
          : t),
        isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {},
      }))
      get().addToast({ type: 'success', message: 'Draft saved successfully.' })
    } else {
      const newTrip = {
        ...wizardData,
        id: generateId(),
        status: 'draft',
        createdAt: now,
        participants: { current: 0, max: wizardData.groupSize?.max || 20 },
        lastSavedStep: get().wizardStep,
      }
      tripsApi.create(payload).then(created => {
        if (created?.id) {
          set(s => ({ trips: s.trips.map(t => t.id === newTrip.id ? { ...t, id: created.id } : t) }))
        }
      }).catch(() => {})
      set(s => ({
        trips: [newTrip, ...s.trips],
        isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {},
      }))
      get().addToast({ type: 'success', message: 'Trip saved as draft.' })
    }
  },

  saveDraft: async () => {
    const { editingTripId, wizardData } = get()
    set({ isLoading: true })
    try {
      if (editingTripId) {
        await tripsApi.update(editingTripId, { ...wizardData, status: 'draft' })
      } else {
        await tripsApi.create({ ...wizardData, status: 'draft' })
      }
      await get().fetchTripsFromAPI()
      set({ isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {}, isLoading: false })
      get().addToast({ type: 'success', message: 'Draft saved successfully.' })
    } catch (err) {
      set({ isLoading: false })
      get().addToast({ type: 'error', message: 'Failed to save draft. Please try again.' })
      console.error('saveDraft:', err)
    }
  },

  autoSaveDraft: async () => {
    const { editingTripId, wizardData } = get()
    set({ isLoading: true })
    try {
      let trip;
      if (editingTripId) {
        trip = await tripsApi.update(editingTripId, { ...wizardData, status: 'draft' })
      } else {
        trip = await tripsApi.create({ ...wizardData, status: 'draft' })
        set({ editingTripId: trip.id })
      }
      await get().fetchTripsFromAPI()
      set({ isLoading: false })
      return trip
    } catch (err) {
      set({ isLoading: false })
      console.error('autoSaveDraft:', err)
      throw err
    }
  },

  publishTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'upcoming' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'upcoming' })
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'success', message: 'Trip published and is now live!' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to publish trip.' })
    }
  },

  publishFromWizard: async () => {
    const { editingTripId, wizardData } = get()
    set({ isLoading: true })
    try {
      if (editingTripId) {
        await tripsApi.update(editingTripId, { ...wizardData, status: 'upcoming' })
      } else {
        await tripsApi.create({ ...wizardData, status: 'upcoming' })
      }
      await get().fetchTripsFromAPI()
      set({ isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {}, currentView: 'upcoming', isLoading: false })
      get().addToast({ type: 'success', message: 'Trip published successfully!' })
    } catch (err) {
      set({ isLoading: false })
      get().addToast({ type: 'error', message: 'Failed to publish trip. Please try again.' })
      console.error('publishFromWizard:', err)
    }
  },

  archiveTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'archived' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'archived' })
      get().addToast({ type: 'info', message: 'Trip archived.' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to archive trip.' })
    }
  },

  deactivateTrip: async (tripId) => {
    // Backend has no deactivated status — store as Draft on server, show deactivated locally
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'deactivated' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'draft' })
      get().addToast({ type: 'warning', message: 'Trip deactivated.' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to deactivate trip.' })
    }
  },

  reactivateTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'upcoming' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'upcoming' })
      get().addToast({ type: 'success', message: 'Trip reactivated and is now upcoming.' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to reactivate trip.' })
    }
  },

  restoreTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'upcoming' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'upcoming' })
      get().addToast({ type: 'success', message: 'Trip restored to upcoming.' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to restore trip.' })
    }
  },

  deleteTrip: async (tripId) => {
    tripsApi.delete(tripId).catch(() => {})
    set(s => ({ trips: s.trips.filter(t => t.id !== tripId) }))
    try {
      await tripsService.deleteTrip(tripId)
      get().addToast({ type: 'error', message: 'Trip deleted permanently.' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to delete trip.' })
    }
  },

  duplicateTrip: async (tripId) => {
    const trip = get().trips.find(t => t.id === tripId)
    if (!trip) return
    set({ isLoading: true })
    try {
      await tripsService.createTrip({ ...trip, title: `${trip.title} (Copy)`, status: 'draft' })
      await get().fetchTripsFromAPI()
      set({ isLoading: false })
      get().addToast({ type: 'success', message: 'Trip duplicated as a new draft.' })
    } catch (err) {
      set({ isLoading: false })
      get().addToast({ type: 'error', message: 'Failed to duplicate trip.' })
    }
  },

  updateTrip: async (tripId, data) => {
    set({ isLoading: true })
    try {
      await tripsService.updateTrip(tripId, data)
      await get().fetchTripsFromAPI()
      set({ isLoading: false })
    } catch (err) {
      set({ isLoading: false })
      get().addToast({ type: 'error', message: 'Failed to update trip.' })
    }
  },

  /* ─────────────────────────────────────────
     PREVIEW
  ───────────────────────────────────────── */
  openPreview: (tripId) => set({ previewTripId: tripId }),
  closePreview: () => set({ previewTripId: null }),

  /* ─────────────────────────────────────────
     TOASTS
  ───────────────────────────────────────── */
  addToast: (toast) => {
    const id = generateToastId()
    set(s => ({ toasts: [...s.toasts, { id, ...toast }] }))
    setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), 4000)
  },
  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),

  /* ─────────────────────────────────────────
     FETCH
  ───────────────────────────────────────── */
  fetchTripsFromAPI: async () => {
    set({ isLoading: true, apiError: null })
    try {
      const trips = await tripsService.getTrips()
      set({ trips, isLoading: false })
    } catch (err) {
      set({ isLoading: false, apiError: err.message })
      console.error('fetchTripsFromAPI failed:', err)
    }
  },
}))

export default useTripsStore
