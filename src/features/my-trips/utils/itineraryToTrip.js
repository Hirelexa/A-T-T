// Converts an Itinerary document (Itineraries → editor sections) into the data
// of a new Trip, so a tailor-made proposal can become a bookable trip
// (client request, Nov 2026: "the itinerary is the first step in selling a
// tailor-made trip").
//
// Section types produced by ItineraryEditor: title, overview, map,
// content (= one day), whatsIncluded, pricing, aboutUs, …

const DAY_PREFIX = /^\s*(day|d[ií]a|jour)\s*\d+\s*[-–—:·.]?\s*/i

function clean(text) {
  return String(text || '').replace(/\s+/g, ' ').trim()
}

function newId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function firstImage(section) {
  if (section?.image) return section.image
  for (const item of section?.items || []) {
    if (item?.image) return item.image
    if (Array.isArray(item?.images) && item.images[0]) return item.images[0]
  }
  return ''
}

/**
 * @param {Array} sections  parsed ItineraryDoc.description
 * @param {string} name     itinerary name
 * @returns {{ wizardData: object, days: Array<{day_number:number,title:string,description:string,overnight_city:string}> }}
 */
export function itineraryToTripDraft(sections = [], name = '') {
  const list = Array.isArray(sections) ? sections : []
  const titleSec = list.find(s => s.type === 'title') || {}
  const overview = list.find(s => s.type === 'overview') || {}
  const mapSec = list.find(s => s.type === 'map') || {}
  const included = list.find(s => s.type === 'whatsIncluded') || {}
  const daySecs = list.filter(s => s.type === 'content')

  const days = daySecs.map((sec, i) => {
    const lines = []
    if (clean(sec.subtitle)) lines.push(clean(sec.subtitle))
    if (clean(sec.headline)) lines.push(clean(sec.headline))
    let overnight = ''
    for (const item of sec.items || []) {
      const t = clean(item.title)
      const d = clean(item.description)
      if (t || d) lines.push(t && d ? `${t}: ${d}` : t || d)
      if (!overnight && item.type === 'accommodation') {
        overnight = clean(item.city || item.address || '')
      }
    }
    return {
      day_number: i + 1,
      title: clean(sec.title).replace(DAY_PREFIX, '') || `Day ${i + 1}`,
      description: lines.join('\n\n'),
      overnight_city: overnight,
    }
  })

  // Photos: cover first, then one photo per following day — the trips site
  // shows gallery photo N while the visitor reads day N.
  const gallery = [
    firstImage(titleSec) || firstImage(daySecs[0]),
    ...daySecs.slice(1).map(firstImage),
  ].filter(Boolean)
  const uniqueGallery = Array.from(new Set(gallery))

  const destination =
    clean(mapSec.locations?.[0]?.text) ||
    clean(titleSec.subtitle).replace(/^architectural journey\s*·\s*/i, '') ||
    ''
  const title = clean(name) || clean(titleSec.title) || 'Untitled trip'
  const about = [clean(titleSec.headline), clean(overview.headline)].filter(Boolean).join('\n\n')

  const toItems = arr =>
    (arr || [])
      .map(x => clean(typeof x === 'string' ? x : x?.text))
      .filter(Boolean)
      .map(label => ({ id: newId('item'), label, description: '' }))

  return {
    days,
    wizardData: {
      title,
      destination,
      about,
      tripOffered: 'recurring', // tailor-made: dates are agreed with the client later
      duration: days.length || 0,
      startDate: '',
      endDate: '',
      coverImage: uniqueGallery[0] || '',
      gallery: uniqueGallery,
      visibility: 'private', // a proposal for one client; make it public in Trip Basics if needed
      tripType: 'trip',
      includedItems: toItems(included.inclusions),
      notIncludedItems: toItems(included.exclusions),
      highlights: [],
      customParagraphs: [],
      groupSize: { min: 1, max: 20 },
    },
  }
}
