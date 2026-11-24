// Converts an Itinerary document (Itineraries → editor sections) into the data
// of a new Trip, so a tailor-made proposal can become a bookable trip
// (client request, Nov 2026: "the itinerary is the first step in selling a
// tailor-made trip").
//
// Section types produced by ItineraryEditor: title, overview, map,
// content (= one day), whatsIncluded, pricing, aboutUs, …
// Items inside sections: accommodation, activity, meal, transport, flight,
// information, text, highlight, image, bookingButton, …
//
// What is carried over: title, destination, about (rich + plain text), days,
// photos (cover + per-day photos linked to their day), included / not
// included, highlights, hotels (accommodation items), prices (pricing
// section) and the link back to the itinerary (sourceItineraryId/Name).

import { escapeHtml, sanitizeHref } from './richText'

const DAY_PREFIX = /^\s*(day|d[ií]a|jour)\s*\d+\s*[-–—:·.]?\s*/i
const MAX_PHOTOS_PER_DAY = 3
const HIGHLIGHT_LABEL_MAX = 24
const HIGHLIGHT_DESCRIPTION_MAX = 200
const PACKAGE_NAME_MAX = 40
const WIZARD_CURRENCIES = ['EUR', 'USD', 'GBP']

function clean(text) {
  return String(text || '').replace(/\s+/g, ' ').trim()
}

// The itinerary editor stores light markdown: **bold**, *italic*, ~~strike~~,
// <u>underline</u> and [text](url).
function stripMarks(text) {
  return String(text || '')
    .replace(/\[([^\]]*)\]\(([^)]*)\)/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/<\/?u>/gi, '')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1$2')
}

function plain(text) {
  return clean(stripMarks(text))
}

// Multi-line plain text (keeps paragraph breaks).
function plainBlock(text) {
  return String(stripMarks(text) || '')
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n+/)
    .map(block => block.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'))
    .filter(Boolean)
    .join('\n\n')
}

function marksToHtml(line) {
  return escapeHtml(line)
    .replace(/\[([^\]]*)\]\(([^)]*)\)/g, (m, label, url) => {
      const href = sanitizeHref(url.replace(/&amp;/g, '&'))
      return href ? `<a href="${escapeHtml(href)}">${label}</a>` : label
    })
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/&lt;u&gt;(.*?)&lt;\/u&gt;/gi, '<u>$1</u>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
}

function blocksToHtml(texts) {
  return texts
    .flatMap(text => String(text || '').replace(/\r\n?/g, '\n').split(/\n\s*\n+/))
    .map(block => block.split('\n').map(l => l.trim()).filter(Boolean))
    .filter(lines => lines.length)
    .map(lines => `<p>${lines.map(marksToHtml).join('<br>')}</p>`)
    .join('')
}

function truncate(text, max) {
  const value = clean(text)
  if (value.length <= max) return value
  const cut = value.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return (space > max * 0.5 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')
}

function newId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function itemImages(item) {
  const urls = []
  if (item?.image) urls.push(item.image)
  if (Array.isArray(item?.images)) urls.push(...item.images.filter(Boolean))
  return urls.filter(u => typeof u === 'string' && u.trim())
}

function firstImage(section) {
  if (section?.image) return section.image
  for (const item of section?.items || []) {
    const [img] = itemImages(item)
    if (img) return img
  }
  return ''
}

// Section photo first, then photos of the day's items (hotel photos go to
// the hotels list instead).
function dayPhotos(section) {
  const urls = []
  if (section?.image) urls.push(section.image)
  for (const item of section?.items || []) {
    if (item?.type === 'accommodation') continue
    urls.push(...itemImages(item))
  }
  return Array.from(new Set(urls)).slice(0, MAX_PHOTOS_PER_DAY)
}

function isDefaultTitle(title, type) {
  const t = clean(title).toLowerCase()
  if (!t) return true
  const name = String(type || '').toLowerCase()
  return t === name || t === `untitled ${name}` || t === 'booking button'
}

function toDate(value) {
  if (!value) return null
  const d = new Date(String(value).slice(0, 10))
  return Number.isNaN(d.getTime()) ? null : d
}

function normalizeCurrency(value, fallback = 'EUR') {
  const code = String(value || '').trim().toUpperCase()
  const symbols = { '€': 'EUR', '$': 'USD', '£': 'GBP' }
  const resolved = symbols[code] || code
  if (WIZARD_CURRENCIES.includes(resolved)) return resolved
  return WIZARD_CURRENCIES.includes(fallback) ? fallback : 'EUR'
}

// "2.450" / "2,450" / "2 450" / "2450.50" / "2.450,50" → number
function parseAmount(raw) {
  let s = String(raw || '').replace(/[\s ']/g, '')
  if (!s) return NaN
  const lastDot = s.lastIndexOf('.')
  const lastComma = s.lastIndexOf(',')
  if (lastDot !== -1 && lastComma !== -1) {
    const decimalSep = lastDot > lastComma ? '.' : ','
    const thousandSep = decimalSep === '.' ? ',' : '.'
    s = s.split(thousandSep).join('').replace(decimalSep, '.')
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sep = lastDot !== -1 ? '.' : ','
    const parts = s.split(sep)
    const tail = parts[parts.length - 1]
    s = parts.length > 2 || tail.length === 3 ? parts.join('') : parts.join('.')
  }
  return Number(s)
}

const AMOUNT = '(\\d{1,3}(?:[.,\\s\\u00a0]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)'
const CURRENCY = '(€|EUR|\\$|USD|US\\$|£|GBP)'
const PRICE_BEFORE = new RegExp(`${CURRENCY}\\s?${AMOUNT}`, 'i')
const PRICE_AFTER = new RegExp(`${AMOUNT}\\s?${CURRENCY}`, 'i')
// Lines that mention money but are not a package price.
const NOT_A_PACKAGE = /deposit|dep[oó]sito|acompte|discount|descuento|supplement|suplemento|suppl[ée]ment|tax(es)?\b|fee\b/i

function findPriceInLine(line) {
  const before = line.match(PRICE_BEFORE)
  const after = line.match(PRICE_AFTER)
  const m = before && (!after || before.index <= after.index) ? { match: before, currency: before[1], amount: before[2] } : (after ? { match: after, currency: after[2], amount: after[1] } : null)
  if (!m) return null
  const amount = parseAmount(m.amount)
  if (!Number.isFinite(amount) || amount <= 0) return null
  const textBefore = clean(
    line.slice(0, m.match.index)
      .replace(/[:\-–—=|]+\s*$/, '')
      .replace(/(^|\s)(from|starting at|desde|a partir de|à partir de|dès)\s*$/i, '$1')
      .replace(/[:\-–—=|(]+\s*$/, '')
      .replace(/^[-•*·\s]+/, '')
  )
  // "From €3,100 in a single room" → "Single room" when nothing precedes the price.
  const textAfter = clean(
    line.slice(m.match.index + m.match[0].length)
      .replace(/\b(per person|per pax|p\.?\s?p\.?|pp|por persona|par personne)\b/gi, '')
      .replace(/^[\s,.;:)\-–—/]*(in|for|en|pour|para)?\s*(an?|the|la|el|une?)?\s+/i, '')
      .replace(/[\s,.;:()\-–—/]+$/, '')
  )
  const label = textBefore || (textAfter ? textAfter.charAt(0).toUpperCase() + textAfter.slice(1) : '')
  return { amount, currency: m.currency.replace(/^US\$$/i, 'USD'), label }
}

function makePackage(name, amount, currency, description = '') {
  return {
    id: newId('pkg'),
    name: truncate(name || 'Price per person', PACKAGE_NAME_MAX) || 'Price per person',
    description: clean(description),
    fullPrice: String(Math.round(amount * 100) / 100),
    currency,
    type: 'Shared',
    availability: 'Unlimited',
  }
}

/**
 * Prices of the itinerary's pricing section(s) → wizard packages.
 * Reads `priceAmount` on the section, structured price lists
 * (packages/prices/priceItems) and price lines in the section's items
 * ("Double room: €2,450 per person").
 */
function extractPackages(pricingSecs, docCurrency) {
  const pkgs = []
  const seen = new Set()
  const add = (name, amount, currency, description) => {
    const pkg = makePackage(name, amount, currency, description)
    const key = `${pkg.name.toLowerCase()}|${pkg.fullPrice}`
    if (seen.has(key)) return
    seen.add(key)
    pkgs.push(pkg)
  }
  for (const sec of pricingSecs) {
    const secCurrency = normalizeCurrency(sec.currency || docCurrency, normalizeCurrency(docCurrency))
    const amount = Number(sec.priceAmount)
    if (Number.isFinite(amount) && amount > 0) add(sec.priceLabel || 'Price per person', amount, secCurrency)

    const lists = [sec.packages, sec.prices, sec.priceItems].filter(Array.isArray)
    for (const list of lists) {
      for (const p of list) {
        const value = Number(p?.price ?? p?.amount ?? p?.priceAmount)
        if (!Number.isFinite(value) || value <= 0) continue
        add(p?.name || p?.title || p?.label, value, normalizeCurrency(p?.currency, secCurrency), plain(p?.description))
      }
    }

    for (const item of sec.items || []) {
      const value = Number(item?.price ?? item?.amount ?? item?.priceAmount)
      if (Number.isFinite(value) && value > 0) {
        add(isDefaultTitle(item.title, item.type) ? '' : plain(item.title), value, normalizeCurrency(item?.currency, secCurrency), '')
        continue
      }
      const text = [item?.title, item?.description, item?.highlightText].filter(Boolean).join('\n')
      for (const rawLine of stripMarks(text).split(/\n|;/)) {
        const line = clean(rawLine)
        if (!line || NOT_A_PACKAGE.test(line)) continue
        const found = findPriceInLine(line)
        if (!found) continue
        const name = found.label || (isDefaultTitle(item.title, item.type) ? '' : plain(item.title))
        add(name, found.amount, normalizeCurrency(found.currency, secCurrency), '')
      }
    }
  }
  return pkgs
}

/**
 * Accommodation items of the day sections → wizard hotels
 * ({ id, image, title, location, price, rating }). The same hotel on several
 * days is listed once; nights come from check-in/out dates, or from the
 * number of days it appears on.
 */
function extractHotels(daySecs) {
  const byName = new Map()
  daySecs.forEach((sec, dayIdx) => {
    for (const item of sec.items || []) {
      if (item?.type !== 'accommodation') continue
      const name = plain(item.title)
      if (isDefaultTitle(name, 'accommodation')) continue
      const key = name.toLowerCase()
      const entry = byName.get(key) || { name, city: '', image: '', days: new Set(), nights: 0 }
      entry.city = entry.city || plain(item.city || item.address || '')
      entry.image = entry.image || itemImages(item)[0] || ''
      entry.days.add(dayIdx)
      const inDate = toDate(item.checkInDate)
      const outDate = toDate(item.checkOutDate)
      if (inDate && outDate && outDate > inDate) {
        entry.nights += Math.round((outDate - inDate) / 86400000)
      }
      byName.set(key, entry)
    }
  })
  return Array.from(byName.values()).map(h => {
    const nights = h.nights || (h.days.size > 1 ? h.days.size : 0)
    const location = [h.city, nights ? `${nights} night${nights === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')
    return { id: newId('hotel'), image: h.image, title: h.name, location, price: '', rating: '' }
  })
}

/**
 * "Highlight" items (outside the pricing section, where they are quote
 * disclaimers) → wizard highlights ({ id, label, description }).
 */
function extractHighlights(sections) {
  const out = []
  const seen = new Set()
  for (const sec of sections) {
    if (sec.type === 'pricing' || sec.type === 'aboutUs') continue
    for (const item of sec.items || []) {
      if (item?.type !== 'highlight') continue
      const text = plain(item.description || item.highlightText)
      const title = isDefaultTitle(item.title, 'highlight') ? '' : plain(item.title)
      const label = truncate(title || text, HIGHLIGHT_LABEL_MAX)
      if (!label) continue
      const description = title ? truncate(text, HIGHLIGHT_DESCRIPTION_MAX) : (text.length > HIGHLIGHT_LABEL_MAX ? truncate(text, HIGHLIGHT_DESCRIPTION_MAX) : '')
      const key = `${label.toLowerCase()}|${description.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ id: newId('item'), label, description })
    }
  }
  return out
}

/**
 * @param {Array} sections  parsed ItineraryDoc.description
 * @param {string} name     itinerary name
 * @param {object} [options]
 * @param {string} [options.itineraryId]  ItineraryDoc id (→ sourceItineraryId)
 * @param {'oneTime'|'recurring'|'catalogue'} [options.tripOffered='oneTime']
 *        Open trip (dates to be added) or Catalogue (no dates)
 * @param {string} [options.currency]     itinerary currency (EUR/USD/GBP)
 * @returns {{ wizardData: object, days: Array<{day_number:number,title:string,description:string,overnight_city:string}> }}
 */
export function itineraryToTripDraft(sections = [], name = '', options = {}) {
  const { itineraryId = null, tripOffered = 'oneTime', currency = 'EUR' } = options || {}
  const list = Array.isArray(sections) ? sections : []
  const titleSec = list.find(s => s.type === 'title') || {}
  const overview = list.find(s => s.type === 'overview') || {}
  const mapSec = list.find(s => s.type === 'map') || {}
  const included = list.find(s => s.type === 'whatsIncluded') || {}
  const pricingSecs = list.filter(s => s.type === 'pricing')
  const daySecs = list.filter(s => s.type === 'content')

  const days = daySecs.map((sec, i) => {
    const lines = []
    if (plain(sec.subtitle)) lines.push(plain(sec.subtitle))
    if (plainBlock(sec.headline)) lines.push(plainBlock(sec.headline))
    let overnight = ''
    for (const item of sec.items || []) {
      const t = plain(item.title)
      const d = plainBlock(item.description || item.highlightText)
      if (t || d) lines.push(t && d ? `${t}: ${d}` : t || d)
      if (!overnight && item.type === 'accommodation') {
        overnight = plain(item.city || item.address || '')
      }
    }
    return {
      day_number: i + 1,
      title: plain(sec.title).replace(DAY_PREFIX, '') || `Day ${i + 1}`,
      description: lines.join('\n\n'),
      overnight_city: overnight,
    }
  })

  // Photos: the cover (title section) first, then each day's photos linked to
  // that day (day = 0-based index) so the trips site shows them while the
  // visitor reads the day.
  const galleryItems = []
  const seenPhotos = new Set()
  const addPhoto = (url, day, alt) => {
    if (!url || seenPhotos.has(url)) return
    seenPhotos.add(url)
    galleryItems.push({ url, caption: '', alt: clean(alt), day })
  }
  const title = clean(name) || plain(titleSec.title) || 'Untitled trip'
  addPhoto(firstImage(titleSec), null, title)
  daySecs.forEach((sec, i) => {
    const dayTitle = days[i]?.title || `Day ${i + 1}`
    dayPhotos(sec).forEach(url => addPhoto(url, i, `Day ${i + 1} — ${dayTitle}`))
  })

  const destination =
    plain(mapSec.locations?.[0]?.text) ||
    plain(titleSec.subtitle).replace(/^architectural journey\s*·\s*/i, '') ||
    ''
  const aboutTexts = [titleSec.headline, overview.headline].filter(t => clean(t))
  const about = aboutTexts.map(plainBlock).filter(Boolean).join('\n\n')
  const aboutHtml = blocksToHtml(aboutTexts)

  const toItems = arr =>
    (arr || [])
      .map(x => plain(typeof x === 'string' ? x : x?.text))
      .filter(Boolean)
      .map(label => ({ id: newId('item'), label, description: '' }))

  const offered = ['oneTime', 'recurring', 'catalogue'].includes(tripOffered) ? tripOffered : 'oneTime'

  return {
    days,
    wizardData: {
      title,
      destination,
      about,
      aboutHtml,
      // Open trip: dates are added in the wizard. Catalogue: never has dates.
      tripOffered: offered,
      duration: days.length || 0,
      startDate: '',
      endDate: '',
      coverImage: galleryItems[0]?.url || '',
      gallery: galleryItems.map(p => p.url),
      galleryItems,
      visibility: 'private', // a proposal for one client; make it public in Trip Basics if needed
      tripType: 'trip',
      includedItems: toItems(included.inclusions),
      notIncludedItems: toItems(included.exclusions),
      highlights: extractHighlights(list),
      hotels: extractHotels(daySecs),
      packages: extractPackages(pricingSecs, currency),
      customParagraphs: [],
      groupSize: { min: 1, max: 20 },
      ...(itineraryId ? { sourceItineraryId: String(itineraryId), sourceItineraryName: title } : {}),
    },
  }
}
