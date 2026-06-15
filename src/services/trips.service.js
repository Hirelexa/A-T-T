import api from '../lib/api'

// Serialize extra wizard fields into a JSON string for the metadata column
const serializeMetadata = (data) => {
  const meta = {}
  const keys = [
    'gallery', 'tripOffered', 'enableWaitlist', 'packages', 'addons',
    'checkoutQuestions', 'eSignature', 'settings', 'customParagraphs',
    'tasks', 'carbonOffset', 'carbonPayer', 'carbonPercentage',
    'offeringAddons', 'tags', 'price', 'currency', 'owner', 'visibility',
    'hasOverview', 'hasBrochure', 'includedItems', 'notIncludedItems', 'about',
  ]
  keys.forEach(k => { if (data[k] !== undefined) meta[k] = data[k] })
  return JSON.stringify(meta)
}

// Convert items array (strings or {id,label} objects) to a newline-separated string
const itemsToStr = (items) => {
  if (!Array.isArray(items)) return items || null
  return items.map(i => typeof i === 'string' ? i : (i.label || '')).filter(Boolean).join('\n') || null
}

// Map a backend Trip object → frontend camelCase shape
const mapTrip = (t) => {
  const today = new Date().toISOString().split('T')[0]
  let status
  if (t.status === 'Published') {
    status = t.end_date && t.end_date < today ? 'past' : 'upcoming'
  } else if (t.status === 'Archived') {
    status = 'archived'
  } else {
    status = 'draft'
  }

  let meta = {}
  try { meta = JSON.parse(t.metadata || '{}') } catch {}

  // includedItems: prefer objects from metadata, fall back to string-split
  const includedItems = meta.includedItems?.length
    ? meta.includedItems
    : (t.includes ? t.includes.split('\n').filter(Boolean).map((s, i) => ({ id: `inc-${i}`, label: s })) : [])
  const notIncludedItems = meta.notIncludedItems?.length
    ? meta.notIncludedItems
    : (t.excludes ? t.excludes.split('\n').filter(Boolean).map((s, i) => ({ id: `exc-${i}`, label: s })) : [])

  const gallery = meta.gallery || (t.cover_image ? [t.cover_image] : [])

  return {
    id: t.id,
    title: t.title,
    destination: t.destination,
    tripType: t.category || '',
    status,
    startDate: t.start_date ? t.start_date.split('T')[0] : '',
    endDate: t.end_date ? t.end_date.split('T')[0] : '',
    duration: t.duration_days || 0,
    coverImage: t.cover_image || gallery[0] || '',
    gallery,
    visibility: meta.visibility || 'public',
    groupSize: { min: t.min_pax ?? 2, max: t.max_pax ?? 20 },
    price: meta.price || (t.packages?.length ? Math.min(...t.packages.map(p => p.price)) : 0),
    currency: meta.currency || 'EUR',
    owner: meta.owner || '',
    participants: { current: 0, max: t.max_pax ?? 20 },
    tags: meta.tags || [],
    createdAt: t.created_at || '',
    about: meta.about || t.description || '',
    itinerary: [],
    cancellationCharges: '',
    includedItems,
    notIncludedItems,
    brochure: null,
    packages: meta.packages || t.packages || [],
    addons: meta.addons || [],
    checkoutQuestions: meta.checkoutQuestions || [],
    eSignature: meta.eSignature || { enabled: false },
    settings: meta.settings || { welcomeMessage: '', discounts: [] },
    slug: t.slug || '',
    lastSavedStep: null,
    customParagraphs: meta.customParagraphs || [],
    tasks: meta.tasks || [],
    tripOffered: meta.tripOffered || 'oneTime',
    enableWaitlist: meta.enableWaitlist !== undefined ? meta.enableWaitlist : true,
    carbonOffset: meta.carbonOffset || false,
    carbonPayer: meta.carbonPayer || 'traveler',
    carbonPercentage: meta.carbonPercentage || 10,
    offeringAddons: meta.offeringAddons !== false,
    hasOverview: meta.hasOverview || false,
    hasBrochure: meta.hasBrochure || false,
  }
}

export const getTrips = async (params) => {
  const res = await api.get('/trips', { params })
  return res.data.map(mapTrip)
}

export const getTrip = async (id) => {
  const res = await api.get(`/trips/${id}`)
  return mapTrip(res.data)
}

export const createTrip = async (data) => {
  const payload = {
    title: data.title || 'Untitled Trip',
    destination: data.destination || '',
    description: data.about || '',
    duration_days: data.duration || null,
    min_pax: data.groupSize?.min || null,
    max_pax: data.groupSize?.max || null,
    cover_image: data.coverImage || data.gallery?.[0] || null,
    includes: itemsToStr(data.includedItems),
    excludes: itemsToStr(data.notIncludedItems),
    category: data.tripType || null,
    slug: data.slug || null,
    start_date: data.startDate || null,
    end_date: data.endDate || null,
    status: data.status === 'upcoming' ? 'Published'
           : data.status === 'archived' ? 'Archived'
           : 'Draft',
    metadata: serializeMetadata(data),
  }
  const res = await api.post('/trips', payload)
  return mapTrip(res.data)
}

export const updateTrip = async (id, data) => {
  const payload = {}
  if (data.title !== undefined)          payload.title = data.title
  if (data.destination !== undefined)    payload.destination = data.destination
  if (data.about !== undefined)          payload.description = data.about
  if (data.duration !== undefined)       payload.duration_days = data.duration
  if (data.groupSize?.min !== undefined) payload.min_pax = data.groupSize.min
  if (data.groupSize?.max !== undefined) payload.max_pax = data.groupSize.max
  if (data.coverImage !== undefined)     payload.cover_image = data.coverImage || data.gallery?.[0] || null
  if (data.tripType !== undefined)       payload.category = data.tripType
  if (data.slug !== undefined)           payload.slug = data.slug
  if (data.startDate !== undefined)      payload.start_date = data.startDate || null
  if (data.endDate !== undefined)        payload.end_date = data.endDate || null
  if (data.includedItems !== undefined)  payload.includes = itemsToStr(data.includedItems)
  if (data.notIncludedItems !== undefined) payload.excludes = itemsToStr(data.notIncludedItems)
  if (data.status !== undefined) {
    payload.status = data.status === 'upcoming' ? 'Published'
                   : data.status === 'archived' ? 'Archived'
                   : 'Draft'
  }
  // Only write metadata when actual wizard fields are present (not status-only updates)
  const META_KEYS = [
    'gallery', 'tripOffered', 'enableWaitlist', 'packages', 'addons',
    'checkoutQuestions', 'eSignature', 'settings', 'customParagraphs',
    'tasks', 'carbonOffset', 'carbonPayer', 'carbonPercentage',
    'offeringAddons', 'tags', 'price', 'currency', 'owner', 'visibility',
    'hasOverview', 'hasBrochure', 'includedItems', 'notIncludedItems', 'about',
  ]
  const hasWizardData = META_KEYS.some(k => data[k] !== undefined)
  if (hasWizardData) payload.metadata = serializeMetadata(data)

  const res = await api.put(`/trips/${id}`, payload)
  return mapTrip(res.data)
}

export const deleteTrip = async (id) => {
  await api.delete(`/trips/${id}`)
}

export const publishTrip = async (id) => {
  const res = await api.post(`/trips/${id}/publish`)
  return mapTrip(res.data)
}

export const addPackage = async (tripId, data) => {
  const res = await api.post(`/trips/${tripId}/packages`, data)
  return res.data
}

export const addItinerary = async (tripId, data) => {
  const res = await api.post(`/trips/${tripId}/itinerary`, data)
  return res.data
}

export const getItinerary = async (tripId) => {
  const res = await api.get(`/trips/${tripId}/itinerary`)
  return res.data
}
