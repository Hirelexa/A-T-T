import { create } from 'zustand'
import { MOCK_TRIPS } from '../data/mockTrips'
import { tripsApi } from '../../../lib/api'

let nextId = 36

const generateId = () => `TRP-${String(nextId++).padStart(3, '0')}`

const generateToastId = () => `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`

const useTripsStore = create((set, get) => ({
  /* ── Data ── */
  trips: MOCK_TRIPS,

  /* ── Navigation ── */
  currentView: 'upcoming', // 'upcoming' | 'past' | 'draft' | 'deactivated' | 'archived'

  /* ── Search / Filter / Sort ── */
  searchQuery: '',
  sortBy: 'date-created-latest',
  selectedTags: [],
  filterOwner: '',
  filterAvailability: '',

  /* ── View Mode ── */
  viewMode: 'list', // 'list' | 'calendar'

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
        t.title.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.owner.toLowerCase().includes(q) ||
        t.tags.some(tag => tag.toLowerCase().includes(q))
      )
    }

    if (selectedTags.length > 0) {
      list = list.filter(t => selectedTags.some(tag => t.tags.includes(tag)))
    }

    switch (sortBy) {
      case 'date-created-latest':  list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break
      case 'date-created-oldest':  list = [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); break
      case 'departure-earliest':   list = [...list].sort((a, b) => new Date(a.startDate) - new Date(b.startDate)); break
      case 'departure-latest':     list = [...list].sort((a, b) => new Date(b.startDate) - new Date(a.startDate)); break
      case 'name-asc':             list = [...list].sort((a, b) => a.title.localeCompare(b.title)); break
      case 'name-desc':            list = [...list].sort((a, b) => b.title.localeCompare(a.title)); break
      case 'price-low':            list = [...list].sort((a, b) => a.price - b.price); break
      case 'price-high':           list = [...list].sort((a, b) => b.price - a.price); break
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
  setCurrentView: (view) => {
    set({ currentView: view, searchQuery: '', selectedTags: [] })
  },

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
        groupSize: { min: 2, max: 20 }, price: 0, currency: 'USD', owner: '',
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
     CRUD OPERATIONS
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

  publishTrip: (tripId) => {
    set(s => ({
      trips: s.trips.map(t => t.id === tripId
        ? { ...t, status: 'upcoming', publishedAt: new Date().toISOString().split('T')[0] }
        : t),
    }))
    get().addToast({ type: 'success', message: 'Trip published and is now live!' })
  },

  publishFromWizard: () => {
    const { editingTripId, wizardData } = get()
    const now = new Date().toISOString().split('T')[0]

    if (editingTripId) {
      set(s => ({
        trips: s.trips.map(t => t.id === editingTripId
          ? { ...t, ...wizardData, status: 'upcoming', publishedAt: now }
          : t),
        isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {},
        currentView: 'upcoming',
      }))
    } else {
      const newTrip = {
        ...wizardData,
        id: generateId(),
        status: 'upcoming',
        createdAt: now,
        publishedAt: now,
        participants: { current: 0, max: wizardData.groupSize?.max || 20 },
      }
      set(s => ({
        trips: [newTrip, ...s.trips],
        isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {},
        currentView: 'upcoming',
      }))
    }
    get().addToast({ type: 'success', message: 'Trip published successfully!' })
  },

  archiveTrip: (tripId) => {
    set(s => ({
      trips: s.trips.map(t => t.id === tripId
        ? { ...t, status: 'archived', archivedAt: new Date().toISOString().split('T')[0] }
        : t),
    }))
    get().addToast({ type: 'info', message: 'Trip archived.' })
  },

  deactivateTrip: (tripId) => {
    set(s => ({
      trips: s.trips.map(t => t.id === tripId
        ? { ...t, status: 'deactivated', deactivatedAt: new Date().toISOString().split('T')[0] }
        : t),
    }))
    get().addToast({ type: 'warning', message: 'Trip deactivated.' })
  },

  reactivateTrip: (tripId) => {
    set(s => ({
      trips: s.trips.map(t => t.id === tripId
        ? { ...t, status: 'upcoming', deactivatedAt: undefined }
        : t),
    }))
    get().addToast({ type: 'success', message: 'Trip reactivated and is now upcoming.' })
  },

  restoreTrip: (tripId) => {
    set(s => ({
      trips: s.trips.map(t => t.id === tripId
        ? { ...t, status: 'upcoming', archivedAt: undefined }
        : t),
    }))
    get().addToast({ type: 'success', message: 'Trip restored to upcoming.' })
  },

  deleteTrip: (tripId) => {
    tripsApi.delete(tripId).catch(() => {})
    set(s => ({ trips: s.trips.filter(t => t.id !== tripId) }))
    get().addToast({ type: 'error', message: 'Trip deleted permanently.' })
  },

  duplicateTrip: (tripId) => {
    const trip = get().trips.find(t => t.id === tripId)
    if (!trip) return
    const now = new Date().toISOString().split('T')[0]
    const duplicate = {
      ...trip,
      id: generateId(),
      title: `${trip.title} (Copy)`,
      status: 'draft',
      createdAt: now,
      participants: { current: 0, max: trip.groupSize?.max || 20 },
    }
    set(s => ({ trips: [duplicate, ...s.trips] }))
    get().addToast({ type: 'success', message: 'Trip duplicated as a new draft.' })
  },

  updateTrip: (tripId, data) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, ...data } : t) }))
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
    setTimeout(() => {
      set(s => ({ toasts: s.toasts.filter(t => t.id !== id) }))
    }, 4000)
  },

  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}))

export default useTripsStore
