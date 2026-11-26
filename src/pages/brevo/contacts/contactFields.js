// Contact field dictionary helpers (client feedback 26/11, B5).
//
// The dictionary comes from GET /contacts/attributes (brevoContactsApi.listAttributes).
// Storage rule (phase 0 contract §2.4): a value lives in contact[maps_to_column]
// when the field maps to a real column, otherwise in contact.attributes[key].
//
// Reading also falls back to older places the same information was stored:
//   1. contact.attributes[key] for column fields (the old detail view wrote
//      country into attributes.country, for example);
//   2. the legacy import keys in LEGACY_FALLBACKS below;
//   3. source ← contact.consent_source (the origin recorded with consent).
// Writing always uses the dictionary key/column; legacy keys are never
// modified or removed.

import { formatDate } from "../../../utils/dates"

export const GROUP_ORDER = ["identity", "preferences", "business", "consent", "custom"]

export const GROUP_LABELS = {
  identity: "Identity & contact",
  preferences: "Preferences & trip interest",
  business: "Business & origin",
  consent: "Consent",
  custom: "Other fields",
  record: "Record",
  legacy: "Legacy import (old database)",
}

// Dictionary key → legacy attribute keys holding the same information.
export const LEGACY_FALLBACKS = {
  first_name: ["NOMBRE"],
  last_name: ["SURNAME"],
  country: ["PAIS", "pais"],
  language: ["IDIOMA", "idioma"],
  landline_phone: ["LANDLINE_PHONE"],
  contact_type: ["TIPO_DE_CONTACTO", "tipo_de_cliente"],
  company: ["company_name"],
  favorite_destinations: ["preferred_destinations"],
}

// Used only when the dictionary can't be loaded, so the page still shows the
// standard fields (same keys/types/groups as the backend seed).
export const FALLBACK_FIELDS = [
  ["first_name", "First name", "text", "identity", "first_name"],
  ["last_name", "Last name", "text", "identity", "last_name"],
  ["email", "Email", "text", "identity", "email"],
  ["phone", "Mobile phone", "text", "identity", "phone"],
  ["landline_phone", "Landline phone", "text", "identity", null],
  ["address", "Address", "text", "identity", null],
  ["city", "City", "text", "identity", null],
  ["postal_code", "Postal code", "text", "identity", null],
  ["country", "Country", "text", "identity", "country"],
  ["language", "Language", "text", "identity", "language"],
  ["nationality", "Nationality", "text", "identity", null],
  ["date_of_birth", "Date of birth", "date", "identity", null],
  ["interests", "Interests", "multi", "preferences", null],
  ["favorite_destinations", "Favourite destinations", "text", "preferences", null],
  ["group_size", "Group size", "number", "preferences", null],
  ["preferred_dates", "Preferred dates", "text", "preferences", null],
  ["company", "Company", "text", "business", null],
  ["job_title", "Job title", "text", "business", null],
  ["source", "Source", "text", "business", null],
  ["contact_type", "Contact type", "text", "business", null],
  ["marketing_opt_in", "Newsletter / marketing consent", "boolean", "consent", "marketing_opt_in"],
].map(([key, label, type, field_group, maps_to_column], i) => ({
  id: `fallback-${key}`, key, name: key, label, type, field_group, maps_to_column,
  options: key === "interests"
    ? ["Tours", "Trips", "Student Trips", "Custom Itineraries", "Corporate Journeys", "All Architecture Programs"]
    : [],
  is_system: true, sort_order: (i + 1) * 10,
}))

// Old-import columns: hidden by default, still selectable in "Columns".
export const LEGACY_COLUMNS = [
  { key: "DESCRIPCION", labelKey: "contacts.descripcion", label: "DESCRIPCION", attrs: ["DESCRIPCION", "description"] },
  { key: "ALTA_EN_LA_BD", labelKey: "contacts.alta_en_lista", label: "ALTA_EN_LA_BD", attrs: ["ALTA_EN_LA_BD", "alta_en_lista"] },
  { key: "TIPO_DE_CONTACTO", labelKey: "contacts.tipo_de_cliente", label: "TIPO_DE_CONTACTO", attrs: ["TIPO_DE_CONTACTO", "tipo_de_cliente"] },
  { key: "BD_NEWSLETTER", labelKey: "contacts.bd_newsletter", label: "BD_NEWSLETTER", attrs: ["BD_NEWSLETTER", "bd_newsletter"] },
  { key: "IDIOMA_OK", labelKey: "contacts.idioma_ok", label: "IDIOMA_OK", attrs: ["IDIOMA_OK"] },
  { key: "IDIOMA", labelKey: "contacts.idioma_language", label: "IDIOMA", attrs: ["IDIOMA", "idioma"] },
  { key: "LANDLINE_PHONE", labelKey: null, label: "LANDLINE_PHONE", attrs: ["LANDLINE_PHONE"] },
  { key: "NOMBRE", labelKey: null, label: "NOMBRE", attrs: ["NOMBRE"] },
  { key: "SURNAME", labelKey: null, label: "SURNAME", attrs: ["SURNAME"] },
  { key: "PAIS", labelKey: "contacts.pais", label: "PAIS", attrs: ["PAIS", "pais"] },
  { key: "MODIFIED_DATE", labelKey: "contacts.modified_date", label: "MODIFIED_DATE", attrs: ["MODIFIED_DATE"] },
  { key: "PASSPORT_ARCHITECT", labelKey: "contacts.passport_architect", label: "PASSPORT ARCHITECT", attrs: ["PASSPORT_ARCHITECT", "passport_architect"] },
  { key: "DISCOUNT", labelKey: "contacts.discount", label: "DISCOUNT", attrs: ["DISCOUNT", "discount"] },
  { key: "TRIPS_INFO", labelKey: "contacts.trips_info", label: "TRIPS INFO", attrs: ["TRIPS_INFO", "trips_info"] },
  { key: "PASSPORT_NUMBERS", labelKey: "contacts.passport_numbers", label: "PASSPORT NUMBERS", attrs: ["PASSPORT_NUMBER", "passport_number", "PASSPORT_NUMBERS", "passport_numbers"] },
]

// Column keys shown when the user has no saved choice (table order follows this list first).
export const DEFAULT_VISIBLE_COLUMNS = [
  "email", "phone", "country", "language", "city", "interests", "source", "created_at", "status",
]

export const PREFERENCE_KEY = "contactsColumns"

export function isEmpty(v) {
  if (v === null || v === undefined) return true
  if (typeof v === "string") return v.trim() === ""
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === "object") return Object.keys(v).length === 0
  return false
}

export function fieldKey(field) {
  return field.key || field.name
}

export function normalizeFields(list) {
  const fields = Array.isArray(list) && list.length ? list : FALLBACK_FIELDS
  return [...fields]
    .map(f => ({ ...f, key: fieldKey(f), options: Array.isArray(f.options) ? f.options : [] }))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
}

/** Raw stored value for a dictionary field, with the documented fallbacks. */
export function resolveFieldValue(contact, field) {
  if (!contact) return undefined
  const key = fieldKey(field)
  const attrs = contact.attributes || {}
  let v
  if (field.maps_to_column) v = contact[field.maps_to_column]
  if (isEmpty(v)) v = attrs[key]
  if (isEmpty(v)) {
    for (const legacy of LEGACY_FALLBACKS[key] || []) {
      if (!isEmpty(attrs[legacy])) { v = attrs[legacy]; break }
    }
  }
  if (key === "address" && isEmpty(v)) {
    const parts = [attrs.address_line_1, attrs.address_line_2].filter(p => !isEmpty(p))
    if (parts.length) v = parts.join(", ")
  }
  if (key === "source" && isEmpty(v)) v = contact.consent_source
  return v
}

export function toList(v) {
  if (isEmpty(v)) return []
  if (Array.isArray(v)) return v.map(x => String(x).trim()).filter(Boolean)
  return String(v).split(/[,;]\s*/).map(x => x.trim()).filter(Boolean)
}

/** Age in whole years from "YYYY-MM-DD" (same rule as contact_fields.compute_age). */
export function computeAge(dob) {
  if (isEmpty(dob)) return null
  const m = String(dob).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  const y = +m[1], mo = +m[2], d = +m[3]
  const now = new Date()
  const ty = now.getFullYear(), tm = now.getMonth() + 1, td = now.getDate()
  const age = ty - y - ((tm < mo || (tm === mo && td < d)) ? 1 : 0)
  return age >= 0 && age < 150 ? age : null
}

export function contactAge(contact, fields) {
  const dobField = fields.find(f => fieldKey(f) === "date_of_birth") || { key: "date_of_birth" }
  return computeAge(resolveFieldValue(contact, dobField))
}

/** Plain-text rendering of a field value ("" when empty). Multi values are joined. */
export function formatFieldValue(field, v, t) {
  if (isEmpty(v)) return ""
  switch (field.type) {
    case "boolean": {
      const yes = v === true || ["true", "yes", "1", "si", "sí"].includes(String(v).toLowerCase())
      return yes ? t("common.yes", "Yes") : t("common.no", "No")
    }
    case "date": return formatDate(v, String(v))
    case "multi": return toList(v).join(", ")
    default:
      if (Array.isArray(v)) return v.join(", ")
      if (typeof v === "object") return JSON.stringify(v)
      return String(v)
  }
}

export function fieldLabel(field, t) {
  const key = fieldKey(field)
  return t(`contactFields.${key}`, field.label || key.replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase()))
}

export function groupLabel(group, t) {
  return t(`contactFields.group.${group}`, GROUP_LABELS[group] || group)
}

/** Fields grouped in GROUP_ORDER (unknown groups go last, before nothing). */
export function groupFields(fields) {
  const groups = {}
  for (const f of fields) {
    const g = f.field_group || "custom"
    ;(groups[g] = groups[g] || []).push(f)
  }
  const order = [...GROUP_ORDER, ...Object.keys(groups).filter(g => !GROUP_ORDER.includes(g))]
  return order.filter(g => groups[g]?.length).map(g => ({ group: g, fields: groups[g] }))
}

/** Value to store for a field from what the form holds (null = cleared). */
export function toStoredValue(field, v) {
  switch (field.type) {
    case "boolean": return !!v
    case "multi": { const list = toList(v); return list.length ? list : null }
    case "number": {
      if (isEmpty(v)) return null
      const n = Number(String(v).replace(",", "."))
      return Number.isFinite(n) ? n : String(v).trim()
    }
    case "date": return isEmpty(v) ? null : String(v).slice(0, 10)
    default: return isEmpty(v) ? null : String(v).trim()
  }
}

/** Value the form input starts with. */
export function toFormValue(field, v) {
  switch (field.type) {
    case "boolean": return v === true || ["true", "yes", "1"].includes(String(v ?? "").toLowerCase())
    case "multi": return toList(v)
    case "date": {
      const m = String(v ?? "").match(/^\d{4}-\d{2}-\d{2}/)
      return m ? m[0] : ""
    }
    default:
      if (isEmpty(v)) return ""
      return Array.isArray(v) ? v.join(", ") : String(v)
  }
}

/** Attribute keys not covered by the dictionary or its fallbacks (shown read-only). */
export function otherAttributeKeys(contact, fields) {
  const known = new Set(fields.map(fieldKey))
  return Object.keys(contact?.attributes || {})
    .filter(k => !known.has(k) && !isEmpty(contact.attributes[k]))
    .sort((a, b) => a.localeCompare(b))
}
