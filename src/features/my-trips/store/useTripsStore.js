import { create } from 'zustand'
import { tripsApi, toursApi, fixImageUrl } from '../../../lib/api'
import { getEffectiveTripStatus, resolveTripDates, slugify, normalizeGalleryItems, normalizePriceDisplay, priceNumber } from '../utils/tripUtils'
import { sanitizeRichHtml, richHtmlToPlainText, plainTextToRichHtml } from '../utils/richText'

const generateToastId = () => `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`

export const DEFAULT_CHECKOUT_QUESTIONS = [
  { id: 'q-default-name',        type: 'text', label: 'Name',          required: true,  editable: true },
  { id: 'q-default-last-name',   type: 'text', label: 'Last Name',     required: true,  editable: true },
  { id: 'q-default-email',       type: 'text', label: 'Email',         required: true,  editable: true },
  { id: 'q-default-address',     type: 'text', label: 'Address',       required: false, editable: true },
  { id: 'q-default-passport',    type: 'text', label: 'Passport',      required: false, editable: true },
  { id: 'q-default-telephone',   type: 'text', label: 'Telephone',     required: false, editable: true },
  { id: 'q-default-dob',         type: 'text', label: 'Date of Birth', required: false, editable: true },
]

export const DEFAULT_WELCOME_MESSAGE = `Thank you for signing up for the upcoming trip to Finland! We’re excited to have you on board.

Before we proceed with your travel arrangements, please take a moment to review the following important points to ensure a smooth journey:

1. **Verify the Validity of Your Passport:** Please make sure that your passport is valid for at least six months beyond your planned stay in Finland.
2. **Check Visa Requirements:** Depending on your country of origin, you may need a visa to enter Finland. Kindly verify whether you need to apply for a visa before your departure.
3. **Medical Requirements from Your Country of Origin:** Some countries may have specific health requirements or vaccinations needed for travel to Finland. Please check with your local health authorities to ensure you're prepared.

We will be in touch for further details.

Artchitectours.`

export function initCheckoutQuestions(existingQuestions) {
  if (!Array.isArray(existingQuestions) || existingQuestions.length === 0) {
    return DEFAULT_CHECKOUT_QUESTIONS.map(q => ({ ...q }))
  }
  const seen = new Set()
  const unique = []
  for (const q of existingQuestions) {
    const key = (q.label || '').trim().toLowerCase()
    if (key && !seen.has(key)) {
      seen.add(key)
      unique.push({ ...q, editable: true })
    }
  }
  return unique
}

export const DEFAULT_POST_BOOKING_TASKS = [
  {
    id: 'default-task-participant-info',
    title: 'Participant information',
    subtitle: 'Information collected after checkout',
    dueText: 'Right after checkout',
    remindersText: 'Auto-reminders active',
    questions: [
      {
        id: 'q-passport-pic',
        type: 'file',
        label: 'Passport document picture',
        required: true,
        editable: true,
      },
    ],
  },
  {
    id: 'default-task-about-you',
    title: 'Tell us about you',
    subtitle: 'Information collected after checkout',
    dueText: 'Right after checkout',
    remindersText: 'Auto-reminders active',
    questions: [
      {
        id: 'q-arch-relation',
        type: 'radio',
        label: 'What is your relation with architecture ?',
        required: true,
        editable: true,
        options: [
          'I am an active Architect',
          'I am a retired Architect',
          'I am an Architecture lover',
        ],
      },
      {
        id: 'q-itinerary-highlight',
        type: 'text',
        label: 'What is your highlight of the itinerary ?',
        required: true,
        editable: true,
      },
      {
        id: 'q-comfortable-english',
        type: 'radio',
        label: 'Are you confortable in english ?',
        required: true,
        editable: true,
        options: [
          'English is not a problem for me',
          'I can understand english',
          'Not at all',
        ],
      },
    ],
  },
  {
    id: 'default-task-health',
    title: 'Tell us about your health',
    subtitle: 'Information collected after checkout',
    dueText: 'Right after checkout',
    remindersText: 'Auto-reminders active',
    questions: [
      {
        id: 'q-mobility-diff',
        type: 'text',
        label: 'Do you have mobility difficulties ?',
        required: true,
        editable: true,
      },
      {
        id: 'q-dietary-rest',
        type: 'text',
        label: 'Do you have any dietary restrictions ?',
        required: true,
        editable: true,
      },
      {
        id: 'q-health-prob',
        type: 'text',
        label: 'Do you have any health problems ?',
        required: true,
        editable: true,
      },
      {
        id: 'q-emergency-contact',
        type: 'text',
        label: 'Do you want to share an emergency contact ?',
        required: true,
        editable: true,
      },
    ],
  },
]

export function cloneDefaultPostBookingTasks() {
  return DEFAULT_POST_BOOKING_TASKS.map(t => ({
    ...t,
    questions: (t.questions || []).map(q => ({
      ...q,
      options: Array.isArray(q.options) ? [...q.options] : undefined,
    })),
  }))
}

export function initPostBookingTasks(existingTasks) {
  if (!Array.isArray(existingTasks) || existingTasks.length === 0) {
    return cloneDefaultPostBookingTasks()
  }
  const titles = new Set(existingTasks.map(t => (t.title || '').trim().toLowerCase()))
  const merged = [...existingTasks]
  for (const defTask of DEFAULT_POST_BOOKING_TASKS) {
    const key = (defTask.title || '').trim().toLowerCase()
    if (!titles.has(key)) {
      merged.push({
        ...defTask,
        questions: (defTask.questions || []).map(q => ({
          ...q,
          options: Array.isArray(q.options) ? [...q.options] : undefined,
        })),
      })
      titles.add(key)
    }
  }
  return merged
}

const defaultCheckoutQs = DEFAULT_CHECKOUT_QUESTIONS.map(q => ({ ...q }))

const defaultTasks = []

function formatDateTime(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const trimmed = dateStr.trim()
  if (!trimmed) return null
  if (trimmed.includes('T')) return trimmed
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T00:00:00Z`
  }
  try {
    const d = new Date(trimmed)
    if (!isNaN(d.getTime())) return d.toISOString()
  } catch {}
  return null
}

// Dates the wizard should persist. Catalogue trips are kept in the inventory
// without dates, so whatever date fields are lying around in wizardData
// (e.g. parsed from legacy WordPress text) must never be written back.
function wizardDates(wizardData = {}) {
  if (wizardData.tripOffered === 'catalogue') return { startDate: '', endDate: '' }
  return { startDate: wizardData.startDate, endDate: wizardData.endDate }
}

// Programme PDF per language (trip_metadata.programPdfs). Trips saved before
// the per-language slots only have `programPdf`, treated as the English one.
export const PROGRAM_PDF_LANGS = ['en', 'es', 'fr']

export function normalizeProgramPdfs(programPdfs, legacyPdf = '') {
  const out = { en: null, es: null, fr: null }
  if (programPdfs && typeof programPdfs === 'object') {
    for (const lang of PROGRAM_PDF_LANGS) {
      const url = programPdfs[lang]
      out[lang] = typeof url === 'string' && url.trim() ? url : null
    }
  } else if (typeof legacyPdf === 'string' && legacyPdf.trim()) {
    out.en = legacyPdf
  }
  return out
}

// Custom paragraphs are edited as rich text: contentHtml is the sanitised
// editor HTML, content its plain-text version (translation pipeline, legacy
// readers). Paragraphs saved before the editor only have `content`.
function normalizeCustomParagraphs(list) {
  return (Array.isArray(list) ? list : []).map((p, i) => {
    const rawHtml = typeof p?.contentHtml === 'string' ? p.contentHtml : ''
    const contentHtml = rawHtml ? sanitizeRichHtml(rawHtml) : plainTextToRichHtml(p?.content || '')
    const content = rawHtml ? richHtmlToPlainText(contentHtml) : String(p?.content || '')
    return { id: p?.id || `para-${i + 1}`, title: String(p?.title || ''), content, contentHtml }
  })
}

// Same TripPackage payload for the wizard sync and the itinerary conversion.
function packageApiPayload(pkg) {
  return {
    name: pkg.name || 'Package',
    price: Number(pkg.fullPrice),
    currency: pkg.currency || 'USD',
    type: pkg.type === 'Private' ? 'Private' : 'Shared',
    min_pax: pkg.minPax ? Number(pkg.minPax) : null,
    max_pax: pkg.maxPax ? Number(pkg.maxPax) : null,
    description: pkg.description || null,
    deposit_amount: pkg.depositAmount ? Number(pkg.depositAmount) : null,
    installment_count: pkg.installmentCount ? Number(pkg.installmentCount) : null,
  }
}

// Optional reduced / club price of a package (client feedback 05/12 #2, #4):
// a positive number, or null when empty.
function withOptionalPrices(pkg) {
  if (!pkg || typeof pkg !== 'object') return pkg
  return { ...pkg, reducedPrice: priceNumber(pkg.reducedPrice), clubPrice: priceNumber(pkg.clubPrice) }
}

// trip_metadata.packages entry for a TripPackage row: by id first, then by
// name (packages created by the last save still carry their local id in the
// metadata) — each metadata entry is used once.
function metaPackagesMatcher(metaPackages) {
  const list = Array.isArray(metaPackages) ? metaPackages.filter(mp => mp && typeof mp === 'object') : []
  const used = new Set()
  return (row) => {
    let match = list.find(mp => !used.has(mp) && mp.id && mp.id === row.id)
    if (!match) match = list.find(mp => !used.has(mp) && mp.name && mp.name === row.name)
    if (!match) return {}
    used.add(match)
    return match
  }
}

function buildTripPayload(wizardData, status = 'draft') {
  // Photos: galleryItems is the source of truth (order, caption, alt text,
  // linked itinerary day); `gallery` + cover_image are kept for older readers.
  const legacyGallery = wizardData.gallery?.length
    ? wizardData.gallery
    : (wizardData.coverImage ? [wizardData.coverImage] : [])
  const galleryItems = normalizeGalleryItems(wizardData.galleryItems, legacyGallery)
    .map(item => ({ ...item, url: fixImageUrl(item.url) }))
  const galleryUrls = galleryItems.map(item => item.url)

  // "About this trip": sanitised rich text + plain text (about/description).
  const rawAboutHtml = typeof wizardData.aboutHtml === 'string' ? wizardData.aboutHtml : ''
  const aboutHtml = rawAboutHtml ? sanitizeRichHtml(rawAboutHtml) : ''
  const about = rawAboutHtml ? richHtmlToPlainText(aboutHtml) : (wizardData.about || '')
  const description = (typeof wizardData.about === 'string' || rawAboutHtml) ? about : (wizardData.description || '')

  const programPdfs = normalizeProgramPdfs(wizardData.programPdfs, wizardData.programPdf)

  const metadata = {
    // See mapApiTrip's `source` comment — trips with no explicit source (i.e. every
    // trip created/edited in this wizard) are tagged "wordpress_import" so they pass
    // the CRM calendar's and the public site's WordPress-only scoping filter.
    source: wizardData.source || 'wordpress_import',
    about,
    ...(aboutHtml ? { aboutHtml } : {}),
    tripType: wizardData.tripType,
    tripOffered: wizardData.tripOffered,
    visibility: wizardData.visibility,
    gallery: galleryUrls,
    galleryItems,
    includedItems: wizardData.includedItems,
    notIncludedItems: wizardData.notIncludedItems,
    highlights: wizardData.highlights,
    hotels: wizardData.hotels,
    // "Arrange your own hotel" note — Catalogue / tailor-made trips only.
    allowOwnAccommodation: !!wizardData.allowOwnAccommodation,
    transport: wizardData.transport,
    customParagraphs: normalizeCustomParagraphs(wizardData.customParagraphs),
    // Downloadable programme (PDF) per language — offered on the trip page
    // behind an email form; without one the site generates it from the page.
    // `programPdf` stays for readers that only know a single PDF.
    programPdfs,
    programPdf: programPdfs.en || programPdfs.es || programPdfs.fr || '',
    ...(wizardData.sourceItineraryId
      ? { sourceItineraryId: String(wizardData.sourceItineraryId), sourceItineraryName: wizardData.sourceItineraryName || '' }
      : {}),
    packages: Array.isArray(wizardData.packages) ? wizardData.packages.map(withOptionalPrices) : wizardData.packages,
    // Which prices the websites show: real | reduced | club | all.
    priceDisplay: normalizePriceDisplay(wizardData.priceDisplay),
    addons: wizardData.addons,
    offeringAddons: wizardData.offeringAddons,
    carbonOffset: wizardData.carbonOffset,
    carbonPayer: wizardData.carbonPayer,
    carbonPercentage: wizardData.carbonPercentage,
    checkoutQuestions: wizardData.checkoutQuestions ?? DEFAULT_CHECKOUT_QUESTIONS.map(q => ({ ...q })),
    // Post-booking checkout task blocks (Step 5) — kept separate from `tasks`,
    // which is reserved for the real ParticipantTask-backed list (Step 3,
    // TripTasksSection) and is never written into trip_metadata.
    postBookingTasks: (wizardData.postBookingTasks && wizardData.postBookingTasks.length > 0) ? wizardData.postBookingTasks : cloneDefaultPostBookingTasks(),
    eSignature: wizardData.eSignature,
    settings: {
      ...(wizardData.settings || {}),
      welcomeMessage: wizardData.settings?.welcomeMessage ?? DEFAULT_WELCOME_MESSAGE,
    },
    groupSize: wizardData.groupSize,
    // Booking lead time + cancellation table for this trip (platform tests
    // 25/11 #2.15). null = use Site settings → Booking defaults.
    bookingPolicy: normalizeBookingPolicy(wizardData.bookingPolicy),
  }

  const durationVal = wizardData.duration != null && wizardData.duration !== '' ? parseInt(wizardData.duration, 10) : null
  const minPax = wizardData.groupSize?.min != null && wizardData.groupSize?.min !== '' ? parseInt(wizardData.groupSize.min, 10) : null
  const maxPax = wizardData.groupSize?.max != null && wizardData.groupSize?.max !== '' ? parseInt(wizardData.groupSize.max, 10) : null
  const dates = wizardDates(wizardData)

  return {
    title: wizardData.title || 'Untitled',
    destination: wizardData.destination || '',
    destination_id: wizardData.destinationId ? String(wizardData.destinationId) : null,
    description,
    duration_days: Number.isInteger(durationVal) && durationVal > 0 ? durationVal : null,
    start_date: formatDateTime(dates.startDate),
    end_date: formatDateTime(dates.endDate),
    // The cover is the first photo of the gallery.
    cover_image: galleryUrls[0] || null,
    min_pax: Number.isInteger(minPax) ? minPax : null,
    max_pax: Number.isInteger(maxPax) ? maxPax : null,
    includes: wizardData.includedItems?.map(i => i.label).filter(Boolean).join(', ') || null,
    excludes: wizardData.notIncludedItems?.map(i => i.label).filter(Boolean).join(', ') || null,
    trip_metadata: JSON.stringify(metadata),
    waitlist_enabled: !!wizardData.waitlistEnabled,
    status,
    ...(wizardData.slug ? { slug: slugify(wizardData.slug) } : (wizardData.title ? { slug: slugify(wizardData.title) } : {})),
    // Trip ID: whatever the admin typed (trimmed); empty → the backend keeps
    // the current one / generates one on create (platform tests 25/11 #1.4).
    ...(typeof wizardData.tripRef === 'string' && wizardData.tripRef.trim() ? { trip_ref: wizardData.tripRef.trim() } : {}),
  }
}

// { leadDays, cancellationTerms: [{ period, charge }], cancellationNote } or null.
export function normalizeBookingPolicy(policy) {
  if (!policy || typeof policy !== 'object') return null
  const lead = Number(policy.leadDays)
  return {
    leadDays: Number.isFinite(lead) && lead >= 0 ? Math.round(lead) : 90,
    cancellationTerms: (Array.isArray(policy.cancellationTerms) ? policy.cancellationTerms : [])
      .map(row => ({ period: String(row?.period || '').trim(), charge: String(row?.charge || '').trim() }))
      .filter(row => row.period || row.charge),
    cancellationNote: String(policy.cancellationNote || '').trim(),
  }
}

// Fallback when Site settings can't be read (same values as the backend default).
export const DEFAULT_BOOKING_SETTINGS = {
  leadDays: 90,
  cancellationTerms: [
    { period: 'More than 90 days', charge: '15%' },
    { period: '65 to 90 days', charge: '25%' },
    { period: '32 to 64 days', charge: '75%' },
    { period: '15 to 31 days', charge: '85%' },
    { period: '7 to 14 days', charge: '95%' },
    { period: 'Less than 7 days', charge: '100%' },
  ],
  cancellationNote: '*Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full/partial refunds under service provider conditions.',
}

// What a save would write, without the status — used to tell whether the
// wizard has unsaved changes (platform tests 25/11 #2.13).
function wizardSignature(wizardData) {
  try {
    const payload = buildTripPayload(wizardData || {}, 'draft')
    delete payload.status
    return JSON.stringify(payload)
  } catch {
    return ''
  }
}

// Stored status to send on save: what the trip already has (never the admin's
// computed tab such as "active"/"past", which used to be written back as the
// raw status — platform tests 25/11 #1.1).
function storedStatusFor(wizardData, editingTripId) {
  if (!editingTripId) return 'draft'
  return wizardData.rawStatus || 'draft'
}

// Readable text of an API error: a FastAPI `detail` object (e.g. the publish
// 409 { message, translations }) arrives JSON-encoded in err.message; a
// proxy timeout has no useful text at all.
function apiErrorText(err) {
  let msg = typeof err?.message === 'string' ? err.message.trim() : ''
  if (msg.startsWith('{')) {
    try {
      const obj = JSON.parse(msg)
      const inner = obj?.message || obj?.detail || obj?.error
      if (typeof inner === 'string' && inner.trim()) msg = inner.trim()
    } catch { /* keep the raw text */ }
  }
  if ([502, 503, 504].includes(err?.status) || /^(failed to fetch|networkerror|load failed|gateway time-?out|bad gateway|service unavailable)/i.test(msg)) {
    return 'the server did not answer in time. Reload the trips list in a minute to check the trip status, then try again if needed.'
  }
  return msg
}

function tripRefErrorFrom(err) {
  const msg = err?.message || ''
  return err?.status === 409 && /trip id/i.test(msg) ? msg : null
}

function mapApiTrip(t, tripTours = []) {
  const { startDate, endDate } = resolveTripDates(t, tripTours)
  const meta = typeof t.trip_metadata === 'string'
    ? (() => { try { return JSON.parse(t.trip_metadata) } catch { return {} } })()
    : (t.trip_metadata || {})

  // Departures (Tour rows) that still exist for this trip — the trips site lists
  // a trip with departures as an open trip even if it's marked Catalogue here.
  const toursSource = Array.isArray(tripTours) && tripTours.length ? tripTours : (Array.isArray(t.tours) ? t.tours : [])
  const scheduledDepartures = toursSource.filter(tour => tour && tour.departure_date && tour.status !== 'cancelled').length

  // Trips saved before the Catalogue option existed have no tripOffered, or the
  // wizard's default "oneTime" stored without any date (e.g. TRIP 000228). A
  // published trip with no date and no departure *is* a catalogue trip (same
  // rule as the trips site), so open it in Catalogue mode instead of demanding
  // dates on save. Drafts keep "oneTime": they may simply not be finished yet.
  const isDateless = !startDate && scheduledDepartures === 0
  const isDraft = String(t.status || '').toLowerCase() === 'draft'
  // A past edition stored as PAST without dates (legacy WordPress trips marked
  // by scripts/mark_legacy_past_trips.py) must stay Past: opening it as
  // Catalogue would rewrite tripOffered and move it to the Catalogue tab.
  const isStoredPast = ['past', 'completed'].includes(String(t.status || '').toLowerCase())
  let tripOffered = meta.tripOffered || (isDateless && !isStoredPast ? 'catalogue' : 'oneTime')
  if (tripOffered === 'oneTime' && isDateless && !isDraft && !isStoredPast) tripOffered = 'catalogue'

  const includedItems = meta.includedItems || []
  const notIncludedItems = meta.notIncludedItems || []
  const rawGallery = meta.gallery?.length
    ? meta.gallery
    : (t.cover_image ? [t.cover_image] : [])
  // galleryItems (order + caption/alt/day) when saved by the photo manager,
  // otherwise built from the legacy URL list.
  const galleryItems = normalizeGalleryItems(
    Array.isArray(meta.galleryItems)
      ? meta.galleryItems.map(item => (item && typeof item === 'object' ? { ...item, url: fixImageUrl(item.url) } : item))
      : [],
    rawGallery.map(fixImageUrl),
  )
  const gallery = galleryItems.map(item => item.url)
  const programPdfs = normalizeProgramPdfs(meta.programPdfs, meta.programPdf)

  // Real TripPackage rows (persisted via syncTripPackages) are the source of truth
  // once they exist — trip_metadata.packages is only a fallback for trips created
  // before this sync existed, or ones with no priced packages yet.
  const metaPackageFor = metaPackagesMatcher(meta.packages)
  const packages = t.packages?.length
    ? t.packages.map(p => {
        const metaPkg = metaPackageFor(p)
        return {
          id: p.id,
          name: p.name || '',
          fullPrice: p.price ?? '',
          currency: p.currency || 'USD',
          type: p.type || 'Shared',
          minPax: p.min_pax ?? '',
          maxPax: p.max_pax ?? '',
          description: p.description || '',
          depositAmount: p.deposit_amount ?? metaPkg.depositAmount ?? '',
          installmentCount: p.installment_count ?? metaPkg.installmentCount ?? '',
          installmentEnabled: Boolean((p.deposit_amount && p.deposit_amount > 0) || metaPkg.installmentEnabled || metaPkg.paymentPlan),
          paymentPlan: metaPkg.paymentPlan || p.payment_plan || null,
          availability: 'Unlimited',
          // Display-only prices live in trip_metadata.packages only.
          reducedPrice: priceNumber(metaPkg.reducedPrice) ?? '',
          clubPrice: priceNumber(metaPkg.clubPrice) ?? '',
        }
      })
    : (meta.packages || []).map(p => ({
        ...p,
        installmentEnabled: Boolean((p.depositAmount && p.depositAmount > 0) || p.installmentEnabled || p.paymentPlan),
      }))

  return {
    // List-view fields
    id: t.id,
    slug: t.slug || '',
    tripRef: t.trip_ref || '',
    title: t.title || 'Untitled',
    destination: t.destination || '',
    destinationId: t.destination_id || null,
    // `status` = admin tab (computed); `rawStatus` = what the backend stores,
    // the only value saves send back; `siteTripType` = backend trip_type.
    status: getEffectiveTripStatus(t, tripTours),
    rawStatus: t.status || 'DRAFT',
    siteTripType: t.trip_type || null,
    startDate: startDate ? startDate.slice(0, 10) : '',
    endDate: endDate ? endDate.slice(0, 10) : '',
    duration: t.duration_days || 0,
    price: 0,
    currency: 'USD',
    owner: '',
    tags: [],
    coverImage: fixImageUrl(t.cover_image || gallery[0] || ''),
    createdAt: t.created_at ? t.created_at.slice(0, 10) : '',
    participants: { current: 0, max: t.max_pax || 20 },
    description: t.description || '',
    category: t.category || '',

    // Wizard fields restored from trip_metadata
    // `source` defaults to "wordpress_import" for trips with no tag at all (i.e. every
    // trip created in this wizard) so they pass the CRM calendar's and the public
    // site's "Scheduled Open Travel Packages" WordPress-only filter, same as real
    // WordPress-migrated trips. Real WordPress imports set their own explicit source.
    source: meta.source || 'wordpress_import',
    about: meta.about || t.description || '',
    aboutHtml: typeof meta.aboutHtml === 'string' ? meta.aboutHtml : '',
    tripType: meta.tripType || '',
    tripOffered,
    scheduledDepartures,
    visibility: meta.visibility || 'public',
    gallery,
    galleryItems,
    groupSize: meta.groupSize || { min: t.min_pax || 1, max: t.max_pax || 20 },
    includedItems,
    notIncludedItems,
    highlights: meta.highlights || [],
    hotels: meta.hotels || [],
    allowOwnAccommodation: !!meta.allowOwnAccommodation,
    transport: meta.transport || [],
    customParagraphs: (Array.isArray(meta.customParagraphs) ? meta.customParagraphs : [])
      .map((p, i) => ({ ...p, id: p?.id || `para-${i + 1}` })),
    programPdfs,
    programPdf: programPdfs.en || programPdfs.es || programPdfs.fr || '',
    sourceItineraryId: meta.sourceItineraryId || null,
    sourceItineraryName: meta.sourceItineraryName || '',
    packages,
    priceDisplay: normalizePriceDisplay(meta.priceDisplay),
    addons: meta.addons || [],
    offeringAddons: meta.offeringAddons !== undefined ? meta.offeringAddons : true,
    carbonOffset: meta.carbonOffset || false,
    carbonPayer: meta.carbonPayer || 'participant',
    checkoutQuestions: initCheckoutQuestions(meta.checkoutQuestions),
    // Real ParticipantTask rows (Step 3, TripTasksSection) — comes from the trip
    // response itself, not trip_metadata, so reopening the wizard shows tasks that
    // were already saved instead of always starting empty.
    tasks: (t.tasks && t.tasks.length > 0) ? t.tasks : defaultTasks,
    postBookingTasks: initPostBookingTasks(meta.postBookingTasks),
    eSignature: meta.eSignature || { enabled: false },
    settings: {
      ...(meta.settings || {}),
      welcomeMessage: meta.settings?.welcomeMessage ?? DEFAULT_WELCOME_MESSAGE,
    },
    bookingPolicy: normalizeBookingPolicy(meta.bookingPolicy),
    waitlistEnabled: !!t.waitlist_enabled,
  }
}

// Required-field gate for the Create Trip wizard's Step 1. The UI marks Trip
// Title, Destination and Dates/Duration with a red "*" and the side card says
// they're "required to publish", but nothing enforced it — buildTripPayload
// silently substitutes title "Untitled"/destination "" and the backend
// TripCreate schema makes every field optional. This is the single source of
// truth for that rule, shared by the wizard ("Next"/"Publish") and the store's
// publishFromWizard() as a last line of defence.
export function validateTripBasics(d = {}) {
  const errors = {}
  if (!d.title || !String(d.title).trim()) errors.title = 'Trip title is required.'
  if (!d.destination || !String(d.destination).trim()) errors.destination = 'Destination is required.'
  if (d.tripOffered === 'catalogue') {
    // Catalogue trips stay in the inventory without dates; duration is optional.
    if (d.duration !== undefined && d.duration !== null && d.duration !== '' && Number(d.duration) !== 0) {
      const dur = Number(d.duration)
      if (!Number.isFinite(dur) || dur < 1) errors.duration = 'Duration must be at least 1 day.'
    }
  } else if (d.tripOffered === 'recurring') {
    const dur = Number(d.duration)
    if (!Number.isFinite(dur) || dur < 1) errors.duration = 'Duration (in days) is required.'
  } else if (['past', 'completed'].includes(String(d.rawStatus || '').toLowerCase()) && !d.startDate && !d.endDate) {
    // A past edition kept without its dates (legacy import): editable as is.
  } else {
    if (!d.startDate) errors.dates = 'Start and end dates are required.'
    else if (!d.endDate) errors.dates = 'End date is required.'
    else if (String(d.endDate).slice(0, 10) < String(d.startDate).slice(0, 10)) errors.dates = 'End date must be on or after the start date.'
  }
  return errors
}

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
  // Signature of the last saved / loaded wizard data (unsaved-changes check).
  wizardBaseline: null,
  // Backend message when the typed Trip ID is already used (shown inline).
  tripRefError: null,

  /* ── Preview ── */
  previewTripId: null,

  /* ── Trip resources (packages / tasks / itinerary) ── */
  tripItinerary: [],
  // Which trip `tripItinerary` belongs to (the photo manager in Trip Basics
  // must not offer the days of a previously opened trip).
  tripItineraryTripId: null,

  /* ── Toasts ── */
  toasts: [],

  /* ── Loading ── */
  isLoading: false,
  apiError: null,

  initFromAPI: async () => {
    set({ isLoading: true })
    try {
      const [tripsData, toursData] = await Promise.all([
        tripsApi.list(0, 2000),
        toursApi.list(0, 2000).catch(() => [])
      ])
      const toursByTrip = {}
      ;(toursData || []).forEach(tour => {
        if (tour.trip_id) {
          toursByTrip[tour.trip_id] = toursByTrip[tour.trip_id] || []
          toursByTrip[tour.trip_id].push(tour)
        }
      })
      if (Array.isArray(tripsData)) {
        set({ trips: tripsData.map(t => mapApiTrip(t, toursByTrip[t.id])) })
      }
    } catch {
      // keep empty on error
    } finally {
      set({ isLoading: false })
    }
  },

  fetchTripsFromAPI: async () => {
    set({ isLoading: true, apiError: null })
    try {
      const [tripsData, toursData] = await Promise.all([
        tripsApi.list(0, 2000),
        toursApi.list(0, 2000).catch(() => [])
      ])
      const toursByTrip = {}
      ;(toursData || []).forEach(tour => {
        if (tour?.trip_id) {
          toursByTrip[tour.trip_id] = toursByTrip[tour.trip_id] || []
          toursByTrip[tour.trip_id].push(tour)
        }
      })
      if (Array.isArray(tripsData)) {
        set({ trips: tripsData.map(t => mapApiTrip(t, toursByTrip[t.id])), isLoading: false })
      } else {
        set({ isLoading: false })
      }
    } catch (err) {
      set({ isLoading: false, apiError: err.message })
      console.error('fetchTripsFromAPI failed:', err)
    }
  },

  /* ─────────────────────────────────────────
     COMPUTED HELPERS
  ───────────────────────────────────────── */
  getCounts: () => {
    const { trips } = get()
    return {
      upcoming:    trips.filter(t => t.status === 'upcoming').length,
      active:      trips.filter(t => t.status === 'active').length,
      past:        trips.filter(t => t.status === 'past').length,
      draft:       trips.filter(t => t.status === 'draft').length,
      deactivated: trips.filter(t => t.status === 'deactivated' || t.status === 'archived').length,
      archived:    trips.filter(t => t.status === 'archived' || t.status === 'deactivated').length,
    }
  },

  getFilteredTrips: () => {
    const { trips, currentView, searchQuery, sortBy, selectedTags } = get()
    let list = trips.filter(t => {
      if (currentView === 'deactivated' || currentView === 'archived') {
        return t.status === 'deactivated' || t.status === 'archived'
      }
      return t.status === currentView
    })

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(t =>
        t.title?.toLowerCase().includes(q) ||
        t.destination?.toLowerCase().includes(q) ||
        String(t.tripRef || '').toLowerCase().includes(q) ||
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
  // `preset` only applies to a new trip, e.g. { tripOffered: 'catalogue' } from
  // the "Add Catalogue Trip" button.
  openWizard: async (tripId = null, preset = null) => {

    const blankData = {
      title: '', slug: '', tripRef: '', destination: '', tripOffered: 'oneTime', startDate: '', endDate: '',
      duration: 0, coverImage: '', gallery: [], galleryItems: [], visibility: 'public',
      groupSize: { min: 1, max: 20 }, owner: '',
      about: '', aboutHtml: '', includedItems: [], notIncludedItems: [],
      allowOwnAccommodation: false,
      customParagraphs: [], programPdf: '', programPdfs: { en: null, es: null, fr: null },
      packages: [], priceDisplay: 'real', addons: [], offeringAddons: true,
      carbonOffset: false,
      checkoutQuestions: DEFAULT_CHECKOUT_QUESTIONS.map(q => ({ ...q })),
      tasks: defaultTasks, postBookingTasks: cloneDefaultPostBookingTasks(),
      eSignature: { enabled: false },
      settings: { welcomeMessage: DEFAULT_WELCOME_MESSAGE },
      bookingPolicy: null,
      tags: [],
    }
    let trip = tripId ? get().trips.find(t => t.id === tripId) : null
    // Deep links (e.g. from the CRM) land here without the trips list ever having
    // been fetched, so `trips` is empty even though the trip itself exists — fetch
    // it directly instead of silently opening a blank wizard.
    if (tripId && !trip) {
      try {
        trip = mapApiTrip(await tripsApi.get(tripId))
      } catch { /* fall back to blank wizard below */ }
    }
    // "Show on" is always the trips site in this wizard (set here, not on
    // mount, so opening a trip doesn't count as an unsaved change).
    const wizardData = trip ? { ...trip, tripType: 'trip' } : { ...blankData, tripType: 'trip', ...(preset || {}) }
    set({
      isWizardOpen: true,
      editingTripId: tripId,
      wizardStep: 1,
      wizardData,
      wizardBaseline: wizardSignature(wizardData),
      tripRefError: null,
      ...(get().tripItineraryTripId !== tripId ? { tripItinerary: [], tripItineraryTripId: null } : {}),
    })
  },

  closeWizard: () => set({ isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {}, wizardBaseline: null, tripRefError: null }),
  setWizardStep: (step) => set({ wizardStep: step }),
  updateWizardData: (data) => set(s => ({
    wizardData: { ...s.wizardData, ...data },
    ...(data && Object.prototype.hasOwnProperty.call(data, 'tripRef') ? { tripRefError: null } : {}),
  })),

  // Unsaved changes = what a save would write differs from the last load/save
  // (platform tests 25/11 #2.13: "Leave without saving?" + beforeunload).
  isWizardDirty: () => {
    const { wizardData, wizardBaseline } = get()
    if (!wizardData || !Object.keys(wizardData).length || wizardBaseline === null) return false
    return wizardSignature(wizardData) !== wizardBaseline
  },
  markWizardClean: () => set(s => ({ wizardBaseline: wizardSignature(s.wizardData) })),

  // After a save: take the server's view of the fields it decides (Trip ID,
  // stored status, trip type) without touching what the admin sees in the form.
  _applySavedTrip: (saved) => {
    if (!saved) return
    set(s => ({
      wizardData: {
        ...s.wizardData,
        ...(saved.trip_ref ? { tripRef: saved.trip_ref } : {}),
        ...(saved.slug ? { slug: saved.slug } : {}),
        rawStatus: saved.status || s.wizardData.rawStatus,
        siteTripType: saved.trip_type || s.wizardData.siteTripType || null,
      },
    }))
  },

  /* ─────────────────────────────────────────
     SAVE AS DRAFT
     keepState = true (the wizard's "Save Draft"): the form stays filled and
     open (platform tests 25/11 #1.2); false closes the wizard after saving.
  ───────────────────────────────────────── */
  saveDraft: async (keepState = false) => {
    const { editingTripId, wizardData } = get()
    // Editing an already-published trip must not silently unpublish it — keep
    // the status the trip has in the database (never the computed tab).
    const payload = buildTripPayload(wizardData, storedStatusFor(wizardData, editingTripId))
    const closeState = { isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {}, wizardBaseline: null }

    try {
      let saved
      let tripId = editingTripId
      if (tripId) {
        saved = await tripsApi.update(tripId, payload)
      } else {
        saved = await tripsApi.create(payload)
        tripId = saved?.id || null
        if (tripId && keepState) set({ editingTripId: tripId })
      }
      if (!tripId) throw new Error('The server did not return the trip.')
      get()._applySavedTrip(saved)
      await get().syncTripPackages(tripId, wizardData.packages)
      await get().syncTripTours(tripId, wizardDates(wizardData))
      set({ tripRefError: null })
      if (keepState) get().markWizardClean()
      else set(closeState)
      get().addToast({ type: 'success', message: editingTripId ? 'Draft saved successfully.' : 'Trip saved as draft.' })
      get().fetchTripsFromAPI().catch(() => {})
      return tripId
    } catch (err) {
      const refError = tripRefErrorFrom(err)
      if (refError) set({ tripRefError: refError })
      get().addToast({ type: 'error', message: err?.message || 'Failed to save draft — changes were not saved to the server.' })
      return null
    }
  },

  /* ─────────────────────────────────────────
     AUTO SAVE (background, keeps wizard open)
  ───────────────────────────────────────── */
  autoSaveDraft: async () => {
    const { editingTripId, wizardData } = get()
    const payload = buildTripPayload(wizardData, storedStatusFor(wizardData, editingTripId))
    try {
      let trip
      if (editingTripId) {
        trip = await tripsApi.update(editingTripId, payload)
      } else {
        trip = await tripsApi.create(payload)
        if (trip?.id) set({ editingTripId: trip.id })
      }
      get()._applySavedTrip(trip)
      if (trip?.id) {
        try {
          await get().syncTripPackages(trip.id)
        } catch (e) {
          console.warn('syncTripPackages failed:', e)
        }
        try {
          await get().syncTripTours(trip.id, wizardDates(wizardData))
        } catch (e) {
          console.warn('syncTripTours failed:', e)
        }
      }
      set({ tripRefError: null })
      get().markWizardClean()
      get().fetchTripsFromAPI().catch(e => console.warn('Background fetchTripsFromAPI failed:', e))
      return trip
    } catch (err) {
      console.error('autoSaveDraft:', err)
      const refError = tripRefErrorFrom(err)
      if (refError) set({ tripRefError: refError })
      get().addToast({ type: 'error', message: err.message || 'Failed to auto-save draft.' })
      throw err
    }
  },

  /* ─────────────────────────────────────────
     PUBLISH
  ───────────────────────────────────────── */
  publishTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'upcoming' } : t) }))
    try {
      await tripsApi.publish(tripId)
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'success', message: 'Trip published and is now live!' })
    } catch (err) {
      await get().fetchTripsFromAPI()
      const text = apiErrorText(err)
      get().addToast({ type: 'error', message: text ? `Failed to publish trip: ${text}` : 'Failed to publish trip.' })
    }
  },

  finishWizardPublish: () => {
    set({ isWizardOpen: false, editingTripId: null, wizardStep: 1, wizardData: {}, wizardBaseline: null, currentView: 'upcoming', isLoading: false })
  },

  // Client feedback 05/12 #21: save with the trip's STORED status (a live trip
  // is never downgraded to draft first), sync packages / departures, then
  // publish and take the server's status. If publishing fails, the trip keeps
  // the status it had (a published trip stays published) and the edits are
  // saved.
  publishFromWizard: async () => {
    const { editingTripId, wizardData } = get()
    const validationErrors = validateTripBasics(wizardData)
    if (Object.keys(validationErrors).length) {
      get().addToast({ type: 'error', message: 'Cannot publish — required trip fields are missing.' })
      throw new Error('Required trip fields are missing')
    }
    const payload = buildTripPayload(wizardData, storedStatusFor(wizardData, editingTripId))
    set({ isLoading: true })

    // 1. Save the edits (status unchanged).
    let tripId = editingTripId
    try {
      let saved
      if (tripId) {
        saved = await tripsApi.update(tripId, payload)
      } else {
        saved = await tripsApi.create(payload)
        tripId = saved?.id || null
        if (tripId) set({ editingTripId: tripId })
      }
      if (!tripId) throw new Error('The server did not return the trip.')
      get()._applySavedTrip(saved)
      await get().syncTripPackages(tripId)
      await get().syncTripTours(tripId, wizardDates(wizardData))
      set({ tripRefError: null })
    } catch (err) {
      set({ isLoading: false })
      const refError = tripRefErrorFrom(err)
      if (refError) set({ tripRefError: refError })
      const text = apiErrorText(err)
      get().addToast({ type: 'error', duration: 10000, message: `Not published — the trip could not be saved${text ? `: ${text}` : '.'}` })
      throw err
    }

    // 2. Publish.
    try {
      const published = await tripsApi.publish(tripId)
      get()._applySavedTrip(published)
    } catch (err) {
      set({ isLoading: false })
      get().markWizardClean()
      get().fetchTripsFromAPI().catch(() => {})
      const wasLive = !['', 'draft', 'daft', 'archived', 'cancelled', 'deactivated'].includes(String(get().wizardData.rawStatus || '').toLowerCase())
      const text = apiErrorText(err)
      get().addToast({
        type: 'error',
        duration: 12000,
        message: `Your changes were saved, but publishing failed${text ? `: ${text}` : '.'}${wasLive ? ' The trip stays published as before.' : ''}`,
      })
      throw err
    }

    await get().fetchTripsFromAPI().catch(() => {})
    const publishedTrip = get().trips.find(t => t.id === tripId)
    set({ isLoading: false })
    get().markWizardClean()
    get().addToast({ type: 'success', duration: 7000, message: 'Trip published — it is live on the website now. The Spanish and French versions are generated in the background.' })
    return publishedTrip || { id: tripId, title: wizardData.title, slug: get().wizardData.slug || wizardData.slug }
  },

  /* ─────────────────────────────────────────
     STATUS CHANGES
  ───────────────────────────────────────── */
  archiveTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'archived' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'archived' })
      get().addToast({ type: 'info', message: 'Trip archived.' })
    } catch {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to archive trip.' })
    }
  },

  deactivateTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'deactivated' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'draft' })
      get().addToast({ type: 'warning', message: 'Trip deactivated.' })
    } catch {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to deactivate trip.' })
    }
  },

  reactivateTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'upcoming' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'upcoming' })
      get().addToast({ type: 'success', message: 'Trip reactivated.' })
    } catch {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to reactivate trip.' })
    }
  },

  restoreTrip: async (tripId) => {
    set(s => ({ trips: s.trips.map(t => t.id === tripId ? { ...t, status: 'upcoming' } : t) }))
    try {
      await tripsApi.update(tripId, { status: 'upcoming' })
      get().addToast({ type: 'success', message: 'Trip restored to upcoming.' })
    } catch {
      await get().fetchTripsFromAPI()
      get().addToast({ type: 'error', message: 'Failed to restore trip.' })
    }
  },

  deleteTrip: async (tripId) => {
    if (!tripId) return
    set(s => ({ trips: s.trips.filter(t => t.id !== tripId) }))

    if (typeof tripId === 'string' && tripId.startsWith('TRP-')) {
      // This id was never confirmed by the server (create/update is still pending or failed),
      // so there is nothing to delete server-side — say so plainly rather than implying a
      // server-confirmed deletion happened.
      get().addToast({ type: 'info', message: 'Trip removed (it was never saved to the server).' })
      return
    }

    try {
      await tripsApi.delete(tripId)
      get().addToast({ type: 'info', message: 'Trip deleted permanently.' })
      await get().fetchTripsFromAPI()
    } catch (err) {
      console.error('deleteTrip error:', err)
      get().addToast({ type: 'error', message: err?.message || 'Failed to delete trip.' })
    }
  },

  duplicateTrip: async (tripId) => {
    const trip = get().trips.find(t => t.id === tripId)
    if (!trip) return
    set({ isLoading: true })
    try {
      const maxPax = trip.participants?.max != null && trip.participants?.max !== '' ? parseInt(trip.participants.max, 10) : null
      await tripsApi.create({
        title: `${trip.title} (Copy)`,
        destination: trip.destination || '',
        destination_id: trip.destinationId ? String(trip.destinationId) : null,
        description: trip.description || '',
        start_date: formatDateTime(trip.startDate),
        end_date: formatDateTime(trip.endDate),
        cover_image: trip.coverImage || null,
        max_pax: Number.isInteger(maxPax) ? maxPax : null,
        trip_metadata: JSON.stringify({ tripType: 'trip' }),
        status: 'draft',
      })
      await get().fetchTripsFromAPI()
      set({ isLoading: false, currentView: 'draft' })
      get().addToast({ type: 'success', message: 'Trip duplicated as a new draft.' })
    } catch (err) {
      set({ isLoading: false })
      get().addToast({ type: 'error', message: err?.message || 'Failed to duplicate trip.' })
    }
  },

  updateTrip: async (tripId, data) => {
    set({ isLoading: true })
    try {
      await tripsApi.update(tripId, data)
      await get().fetchTripsFromAPI()
      set({ isLoading: false })
    } catch {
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
     TRIP RESOURCES (packages / tasks / itinerary)
  ───────────────────────────────────────── */
  // Reconciles the wizard's local package list (Step 3) against real TripPackage rows,
  // so pricing set in the wizard is actually queryable/bookable (previously Step 3 only
  // wrote to trip_metadata — see buildTripPayload — and was invisible to the booking
  // API's resolve_public_package()). A local package's `id` doubles as the sync key:
  // once a package round-trips through addPackage, its local id is overwritten with the
  // real backend id, so the next sync recognizes it and calls updatePackage instead.
  syncTripPackages: async (tripId, packagesOverride = null) => {
    // packagesOverride lets callers that clear wizardData synchronously (saveDraft's
    // fire-and-forget branches) pass the list captured *before* it's wiped, since by
    // the time the create/update promise resolves, get().wizardData may already be {}.
    const localPackages = packagesOverride ?? (get().wizardData.packages || [])
    if (!tripId) return localPackages

    let existingIds = []
    try {
      const trip = await tripsApi.get(tripId)
      existingIds = (trip.packages || []).map(p => p.id)
    } catch {
      return localPackages
    }

    const keptIds = new Set()
    const syncedPackages = []

    for (const pkg of localPackages) {
      const price = Number(pkg.fullPrice)
      if (!pkg.fullPrice || Number.isNaN(price)) {
        // Not priced yet — nothing meaningful to persist as a real package.
        syncedPackages.push(pkg)
        continue
      }
      const payload = packageApiPayload(pkg)
      if (existingIds.includes(pkg.id)) {
        await tripsApi.updatePackage(tripId, pkg.id, payload).catch(err => console.error('updatePackage failed', pkg.id, err))
        keptIds.add(pkg.id)
        syncedPackages.push(pkg)
      } else {
        const created = await tripsApi.addPackage(tripId, payload).catch(err => { console.error('addPackage failed', err); return null })
        if (created?.id) {
          keptIds.add(created.id)
          syncedPackages.push({ ...pkg, id: created.id })
        } else {
          syncedPackages.push(pkg)
        }
      }
    }

    // Anything that existed on the backend but is no longer in the local list was
    // removed in the UI (PackageForm's delete button) — remove it server-side too.
    const toDelete = existingIds.filter(id => !keptIds.has(id))
    await Promise.all(toDelete.map(id => tripsApi.deletePackage(tripId, id).catch(err => console.error('deletePackage failed', id, err))))

    set(s => ({ wizardData: { ...s.wizardData, packages: syncedPackages } }))
    return syncedPackages
  },

  // A trip's start/end date live on the Trip row itself (buildTripPayload's
  // start_date/end_date), but the CRM calendar and the public site's "Scheduled
  // Open Travel Packages" section both read from real Tour rows (departure_date),
  // not from the trip. Without this, a trip saved with a date never got a
  // matching Tour row, so it silently never showed up in either place.
  syncTripTours: async (tripId, datesOverride = null) => {
    if (!tripId) return
    const startDate = datesOverride?.startDate ?? get().wizardData.startDate
    const endDate = datesOverride?.endDate ?? get().wizardData.endDate
    const departureDate = formatDateTime(startDate)
    if (!departureDate) return
    const returnDate = formatDateTime(endDate) || departureDate

    let existingTours = []
    try {
      existingTours = await toursApi.list(0, 100, tripId)
    } catch {
      return
    }

    try {
      if (existingTours.length > 0) {
        // Deliberately not touching available_slots here — once a Tour row exists,
        // its real capacity is managed on the Inventory page (InventoryPage.jsx),
        // which reflects actual bookings. Overwriting it on every autosave would
        // silently clobber an admin's manual capacity edit.
        // Only a single, unbooked departure follows the wizard's dates: with
        // several departures (or bookings) Manage dates owns them — rewriting
        // "the first one" moved booked departures (platform tests 25/11).
        const live = existingTours.filter(t => t && String(t.status || 'scheduled').toLowerCase() !== 'cancelled')
        if (live.length === 1 && !(Number(live[0].booked_slots) > 0)) {
          await toursApi.update(live[0].id, { departure_date: departureDate, return_date: returnDate })
        }
      } else {
        // Seed initial capacity from the trip's own Group Size (max pax) — a real
        // field the operator already set on Step 1 — instead of a hardcoded number
        // unrelated to what they configured. Only used once, at creation.
        const maxPax = Number(get().wizardData.groupSize?.max)
        await toursApi.create({
          trip_id: tripId,
          departure_date: departureDate,
          return_date: returnDate,
          available_slots: Number.isFinite(maxPax) && maxPax > 0 ? maxPax : 1,
          status: 'scheduled',
        })
      }
    } catch (err) {
      console.error('syncTripTours:', err)
    }
  },

  addTripPackage: async (tripId, data) => {
    try {
      const created = await tripsApi.addPackage(tripId, data)
      get().addToast({ type: 'success', message: 'Package added.' })
      return created
    } catch {
      get().addToast({ type: 'error', message: 'Failed to add package.' })
      return null
    }
  },

  addTripTask: async (tripId, data) => {
    try {
      const created = await tripsApi.addTask(tripId, data)
      get().addToast({ type: 'success', message: 'Task added.' })
      return created
    } catch {
      get().addToast({ type: 'error', message: 'Failed to add task.' })
      return null
    }
  },

  // Adds several tasks in a row (e.g. "Add example tasks") with one toast
  // instead of one per task. Returns the created tasks.
  addTripTasks: async (tripId, list = []) => {
    const created = []
    for (const data of list) {
      try {
        const task = await tripsApi.addTask(tripId, data)
        if (task) created.push({ ...data, ...task })
      } catch (err) {
        console.warn('addTripTasks: task not added', data?.title, err)
      }
    }
    if (created.length === list.length) {
      get().addToast({ type: 'success', message: `${created.length} task${created.length === 1 ? '' : 's'} added.` })
    } else {
      get().addToast({ type: 'error', message: `Only ${created.length} of ${list.length} tasks could be added.` })
    }
    return created
  },

  updateTripTask: async (tripId, taskId, data) => {
    try {
      const updated = await tripsApi.updateTask(tripId, taskId, data)
      get().addToast({ type: 'success', message: 'Task updated.' })
      return updated
    } catch {
      get().addToast({ type: 'error', message: 'Failed to update task.' })
      return null
    }
  },

  // Drag & drop of participant tasks (platform tests 25/11 #2.1): saves the
  // new order of one stage (and moves the tasks to it). Returns the server's
  // ordered list, or null on failure.
  reorderTripTasks: async (tripId, ids, stage = null) => {
    try {
      return await tripsApi.reorderTasks(tripId, ids, stage)
    } catch (err) {
      get().addToast({ type: 'error', message: err?.message || 'Failed to save the new task order.' })
      return null
    }
  },

  deleteTripTask: async (tripId, taskId) => {
    try {
      await tripsApi.deleteTask(tripId, taskId)
      get().addToast({ type: 'success', message: 'Task deleted.' })
      return true
    } catch {
      get().addToast({ type: 'error', message: 'Failed to delete task.' })
      return false
    }
  },

  /**
   * Itinerary → Trip: creates a DRAFT trip from an itinerary document's
   * content (see utils/itineraryToTrip) plus one itinerary day per day
   * section and one bookable package per price found in the itinerary.
   * Returns the new trip id (or null). The caller links the itinerary to it
   * and opens /edit-trip/:id to finish dates and prices.
   */
  createTripFromItinerary: async ({ wizardData, days = [] }) => {
    const base = {
      checkoutQuestions: DEFAULT_CHECKOUT_QUESTIONS.map(q => ({ ...q })),
      postBookingTasks: cloneDefaultPostBookingTasks(),
      settings: { welcomeMessage: DEFAULT_WELCOME_MESSAGE },
      packages: [], addons: [], offeringAddons: true,
      programPdf: '', programPdfs: { en: null, es: null, fr: null },
      allowOwnAccommodation: false,
    }
    try {
      const created = await tripsApi.create(buildTripPayload({ ...base, ...wizardData }, 'draft'))
      if (!created?.id) throw new Error('The server did not return the new trip.')
      for (const day of days) {
        try {
          await tripsApi.addItineraryDay(created.id, day)
        } catch (e) {
          console.warn('createTripFromItinerary: day not added', day.day_number, e)
        }
      }
      // Prices from the itinerary become real TripPackage rows (as the wizard's
      // package sync would do), so they show up in Pricing & Add-ons.
      for (const pkg of wizardData?.packages || []) {
        const price = Number(pkg.fullPrice)
        if (!pkg.fullPrice || Number.isNaN(price)) continue
        try {
          await tripsApi.addPackage(created.id, packageApiPayload(pkg))
        } catch (e) {
          console.warn('createTripFromItinerary: package not added', pkg.name, e)
        }
      }
      get().fetchTripsFromAPI().catch(() => {})
      get().addToast({ type: 'success', message: 'Trip created from the itinerary.' })
      return created.id
    } catch (err) {
      get().addToast({ type: 'error', message: err?.message || 'Could not create the trip from this itinerary.' })
      return null
    }
  },

  /**
   * Records on an existing trip which itinerary document it was connected to
   * (trip_metadata.sourceItineraryId / sourceItineraryName — the wizard shows
   * "Created from itinerary: …"). Merges into the trip's current metadata so
   * nothing else is lost. Returns true on success.
   */
  linkTripToItinerary: async (tripId, itinerary) => {
    if (!tripId || !itinerary?.id) return false
    const sourceItineraryId = String(itinerary.id)
    const sourceItineraryName = itinerary.name || ''
    try {
      const trip = await tripsApi.get(tripId)
      let meta = trip?.trip_metadata || {}
      if (typeof meta === 'string') {
        try { meta = JSON.parse(meta) || {} } catch { meta = {} }
      }
      if (meta.sourceItineraryId === sourceItineraryId && meta.sourceItineraryName === sourceItineraryName) return true
      await tripsApi.update(tripId, {
        trip_metadata: JSON.stringify({ ...meta, sourceItineraryId, sourceItineraryName }),
      })
      set(s => ({
        trips: s.trips.map(t => t.id === tripId ? { ...t, sourceItineraryId, sourceItineraryName } : t),
        wizardData: s.editingTripId === tripId ? { ...s.wizardData, sourceItineraryId, sourceItineraryName } : s.wizardData,
      }))
      return true
    } catch (err) {
      console.error('linkTripToItinerary failed:', err)
      return false
    }
  },

  fetchTripItinerary: async (tripId) => {
    try {
      const data = await tripsApi.listItinerary(tripId)
      if (Array.isArray(data)) set({ tripItinerary: data, tripItineraryTripId: tripId })
    } catch {
      // keep existing on error
    }
  },

  addTripItineraryDay: async (tripId, data) => {
    try {
      const created = await tripsApi.addItineraryDay(tripId, data)
      await get().fetchTripItinerary(tripId)
      get().addToast({ type: 'success', message: 'Itinerary day added.' })
      return created
    } catch {
      get().addToast({ type: 'error', message: 'Failed to add itinerary day.' })
      return null
    }
  },

  updateTripItineraryDay: async (tripId, dayId, data) => {
    try {
      const updated = await tripsApi.updateItineraryDay(tripId, dayId, data)
      await get().fetchTripItinerary(tripId)
      get().addToast({ type: 'success', message: 'Itinerary day updated.' })
      return updated
    } catch (err) {
      console.error('updateTripItineraryDay error:', err)
      get().addToast({ type: 'error', message: 'Failed to update itinerary day.' })
      return null
    }
  },

  // Itinerary days drag & drop / ↑↓ (Agathe feedback 05/12). The day numbers
  // already in use are handed out again in the new order — same rule as the
  // backend PUT /trips/{id}/itinerary/reorder (missing or duplicated numbers
  // → 1..n). The list updates at once; on failure it reloads from the server.
  reorderTripItineraryDays: async (tripId, orderedIds) => {
    const current = get().tripItinerary || []
    const byId = new Map(current.map(d => [d.id, d]))
    if (orderedIds.length !== current.length || orderedIds.some(id => !byId.has(id))) return false
    let numbers = current.map(d => d.day_number)
    if (numbers.some(n => n == null || n === '') || new Set(numbers.map(Number)).size !== numbers.length) {
      numbers = current.map((_, i) => i + 1)
    }
    numbers = numbers.map(Number).sort((a, b) => a - b)
    const next = orderedIds.map((id, i) => ({ ...byId.get(id), day_number: numbers[i] }))
    set({ tripItinerary: next })
    try {
      try {
        const saved = await tripsApi.reorderItinerary(tripId, orderedIds)
        if (Array.isArray(saved)) set({ tripItinerary: saved, tripItineraryTripId: tripId })
      } catch (err) {
        // A backend without the reorder endpoint answers 404 (it reads
        // "reorder" as a day id): save the days that moved one by one.
        if (err?.status !== 404 && err?.status !== 405) throw err
        for (const day of next) {
          if (Number(byId.get(day.id).day_number) !== day.day_number) {
            await tripsApi.updateItineraryDay(tripId, day.id, { day_number: day.day_number })
          }
        }
        await get().fetchTripItinerary(tripId)
      }
      get().addToast({ type: 'success', message: 'Day order saved.' })
      return true
    } catch (err) {
      console.error('reorderTripItineraryDays error:', err)
      await get().fetchTripItinerary(tripId)
      get().addToast({ type: 'error', message: `Could not save the new day order${err?.message ? ` (${err.message})` : ''}.` })
      return false
    }
  },

  deleteTripItineraryDay: async (tripId, dayId) => {
    try {
      await tripsApi.deleteItineraryDay(tripId, dayId)
      await get().fetchTripItinerary(tripId)
      get().addToast({ type: 'success', message: 'Itinerary day deleted.' })
      return true
    } catch (err) {
      console.error('deleteTripItineraryDay error:', err)
      get().addToast({ type: 'error', message: 'Failed to delete itinerary day.' })
      return false
    }
  },

  /* ─────────────────────────────────────────
     TOASTS
  ───────────────────────────────────────── */
  // `duration` (ms, optional): long messages such as publish errors stay up longer.
  addToast: (toast) => {
    const id = generateToastId()
    set(s => ({ toasts: [...s.toasts, { id, ...toast }] }))
    setTimeout(() => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })), toast?.duration || 4000)
  },
  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),


}))

export default useTripsStore
