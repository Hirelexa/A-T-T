import { useEffect, useState, useCallback, useMemo } from "react"
import { 
  Plus, 
  Trash2, 
  X, 
  Eye, 
  Edit,
  Globe,
  Sliders,
  Settings,
  Mail,
  User,
  Filter,
  CheckCircle,
  XCircle,
  Inbox,
  HelpCircle,
  PlusCircle,
  Calendar
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoSegmentsApi, brevoContactsApi } from "../../lib/brevoApi"
import { fieldLabel } from "./contacts/contactFields"

const CATEGORY_LABELS = {
  email_marketing: "Email Marketing",
  sms_marketing: "SMS Marketing",
  demographics: "Demographics",
  sales: "Sales",
}
const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS)

// Only these four condition fields are allowed — matches the backend
// allow-list in brevo_services/app/schemas.py (ALLOWED_SEGMENT_FIELDS) and
// segments_engine.py, which reject/ignore any other field.
// Mirrors backend/brevo_services/app/segments_engine.py's real allowlist
// (fetched live via GET /segments/fields where available — this list is the
// static fallback/default set so the builder still works before that call
// resolves, and stays a readable reference of what's supported).
const FIELD_OPTIONS = [
  { value: "status", label: "Status" },
  { value: "email", label: "Email" },
  { value: "first_name", label: "First name" },
  { value: "last_name", label: "Last name" },
  { value: "phone", label: "Phone" },
  { value: "country", label: "Country" },
  { value: "language", label: "Language" },
  { value: "marketing_opt_in", label: "Marketing opt-in" },
  { value: "tags", label: "Tag" },
  { value: "created_at", label: "Created at" },
  { value: "consent_at", label: "Consent given at" },
  { value: "unsubscribed_at", label: "Unsubscribed at" },
  { value: "attribute:bd_newsletter", label: "BD Newsletter (Consent)" },
  { value: "attribute:idioma", label: "Language (Idioma)" },
  { value: "attribute:tipo_de_cliente", label: "Client Type (Tipo de cliente)" },
]

const STRING_OPS = [
  { value: "equals", label: "is" },
  { value: "not_equals", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "starts_with", label: "starts with" },
  { value: "ends_with", label: "ends with" },
  { value: "is_empty", label: "is empty" },
  { value: "not_empty", label: "is not empty" },
]
const DATE_OPS = [
  { value: "greater_than", label: "after" },
  { value: "less_than", label: "before" },
  { value: "equals", label: "on" },
  { value: "is_empty", label: "is empty" },
  { value: "not_empty", label: "is not empty" },
]

const OPERATORS_BY_FIELD = {
  status: [{ value: "equals", label: "is" }],
  email: STRING_OPS,
  first_name: STRING_OPS,
  last_name: STRING_OPS,
  phone: STRING_OPS,
  country: STRING_OPS,
  language: STRING_OPS,
  marketing_opt_in: [{ value: "equals", label: "is" }, { value: "not_equals", label: "is not" }],
  tags: [{ value: "contains", label: "includes" }, { value: "is_empty", label: "is empty" }, { value: "not_empty", label: "is not empty" }],
  created_at: DATE_OPS,
  consent_at: DATE_OPS,
  unsubscribed_at: DATE_OPS,
  "attribute:idioma": STRING_OPS,
  "attribute:tipo_de_cliente": STRING_OPS,
  "attribute:bd_newsletter": STRING_OPS,
}

// Operators for contact-dictionary fields (attribute:<key>), by field type.
// The backend compares attribute values as text, so numbers only get is / is
// not, and dates (stored as YYYY-MM-DD) get before / after.
const OPERATORS_BY_TYPE = {
  text: STRING_OPS,
  category: [
    { value: "equals", label: "is" },
    { value: "not_equals", label: "is not" },
    { value: "is_empty", label: "is empty" },
    { value: "not_empty", label: "is not empty" },
  ],
  multi: [
    { value: "contains", label: "includes" },
    { value: "does_not_contain", label: "does not include" },
    { value: "is_empty", label: "is empty" },
    { value: "not_empty", label: "is not empty" },
  ],
  number: [
    { value: "equals", label: "is" },
    { value: "not_equals", label: "is not" },
    { value: "is_empty", label: "is empty" },
    { value: "not_empty", label: "is not empty" },
  ],
  date: DATE_OPS,
  boolean: [{ value: "equals", label: "is" }, { value: "not_equals", label: "is not" }],
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-305 scale-100" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 text-sm text-gray-600">
          {children}
        </div>
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  const isError = toast.type === "error"
  return (
    <div className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold z-50 animate-slide-up ${
      isError 
        ? "bg-red-50 text-red-800 border-red-100" 
        : "bg-green-50 text-green-800 border-green-100"
    }`}>
      {isError ? <XCircle size={18} className="text-red-500" /> : <CheckCircle size={18} className="text-green-500" />}
      {toast.message}
    </div>
  )
}

export default function BrevoSegmentsPage() {
  const { t } = useLanguage()
  const [predefined, setPredefined] = useState([])
  const [custom, setCustom] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  
  const [showModal, setShowModal] = useState(false)
  const [editingSegment, setEditingSegment] = useState(null)
  
  const [viewingSegmentContacts, setViewingSegmentContacts] = useState(null)
  const [segmentContactsList, setSegmentContactsList] = useState([])
  const [loadingContacts, setLoadingContacts] = useState(false)

  const showToast = (message, type = "success") => { 
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) 
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, c] = await Promise.all([
        brevoSegmentsApi.predefined(), 
        brevoSegmentsApi.list()
      ])
      setPredefined(p)
      setCustom(c)
    } catch (e) {
      showToast(e.message || "Failed to load segments", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleDeleteSegment = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete segment "${name}"?`)) return
    try {
      await brevoSegmentsApi.remove(id)
      showToast("Segment deleted successfully")
      load()
    } catch (e) {
      showToast(e.message || "Failed to delete segment", "error")
    }
  }

  const handleFetchPredefinedContacts = async (seg) => {
    setLoadingContacts(true)
    setViewingSegmentContacts(seg)
    try {
      const list = await brevoSegmentsApi.predefinedContacts(seg.key)
      setSegmentContactsList(list)
    } catch (err) {
      showToast(err.message || "Failed to load segment contacts", "error")
    } finally {
      setLoadingContacts(false)
    }
  }

  const handleFetchCustomContacts = async (seg) => {
    setLoadingContacts(true)
    setViewingSegmentContacts(seg)
    try {
      const list = await brevoSegmentsApi.contacts(seg.id)
      setSegmentContactsList(list)
    } catch (err) {
      showToast(err.message || "Failed to load segment contacts", "error")
    } finally {
      setLoadingContacts(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("nav.segments", "Segments")}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {t("segments.subtitle", "Target the right contacts across Email Marketing, SMS Marketing, Demographics, and Sales.")}
        </p>
      </div>

      {/* Predefined Segments */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
          <Globe size={16} className="text-teal-600" />
          <span>{t("segments.predefined", "Predefined Segments")}</span>
        </h2>
        {loading ? (
          <div className="py-8 text-center text-xs text-gray-400">
            <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2"></div>
            <span>{t("segments.loading_predefined", "Loading predefined segments...")}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {predefined.map(seg => (
              <div key={seg.key} className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all flex flex-col justify-between h-36">
                <div className="flex items-center justify-between">
                  <span className="bg-teal-50 border border-teal-100 text-teal-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {t("segments.category." + seg.category, CATEGORY_LABELS[seg.category] || seg.category)}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-gray-800">{seg.contact_count}</span>
                    <button 
                      onClick={() => handleFetchPredefinedContacts(seg)} 
                      className="p-1 rounded text-gray-400 hover:text-[#2563EB] hover:bg-teal-50 transition-colors cursor-pointer"
                      title="View Contacts"
                    >
                      <Eye size={15} />
                    </button>
                  </div>
                </div>
                <div className="mt-3">
                  <h3 className="text-sm font-bold text-gray-950 truncate">{seg.name}</h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">{seg.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Segments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
            <Sliders size={16} className="text-teal-600" />
            <span>{t("segments.custom", "Custom Segments")}</span>
          </h2>
          <button 
            onClick={() => setShowModal(true)}
            className="inline-flex items-center justify-center gap-1 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Plus size={13} />
            <span>{t("actions.new_segment", "New Segment")}</span>
          </button>
        </div>

        {custom.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200/80 p-8 text-center text-gray-400 shadow-sm">
            <Inbox size={28} className="mx-auto text-gray-300 mb-2" />
            <span className="text-xs">{t("segments.no_custom", "No custom segments created yet. Click \"New Segment\" to start.")}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {custom.map(seg => (
              <div key={seg.id} className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all flex flex-col justify-between h-36">
                <div className="flex items-center justify-between">
                  <span className="bg-blue-50 border border-blue-100 text-blue-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    {t("segments.category." + seg.category, CATEGORY_LABELS[seg.category] || seg.category)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-bold text-gray-800 mr-1">{seg.contact_count}</span>
                    <button 
                      onClick={() => handleFetchCustomContacts(seg)} 
                      className="p-1 rounded text-gray-400 hover:text-[#2563EB] hover:bg-teal-50 transition-colors cursor-pointer"
                      title="View Contacts"
                    >
                      <Eye size={15} />
                    </button>
                    <button 
                      onClick={() => { setEditingSegment(seg); setShowModal(true); }} 
                      className="p-1 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                      title="Edit Segment"
                    >
                      <Edit size={15} />
                    </button>
                    <button 
                      onClick={() => handleDeleteSegment(seg.id, seg.name)} 
                      className="p-1 rounded text-gray-400 hover:text-red-650 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete Segment"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <div className="mt-3">
                  <h3 className="text-sm font-bold text-gray-950 truncate">{seg.name}</h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {t("segments.matches", "Matches")} <strong className="text-gray-700 font-bold">{seg.criteria?.match === "any" ? t("segments.any", "any") : t("segments.all", "all")}</strong> {t("segments.of_conditions", "of")} {seg.criteria?.conditions?.length || 0} {t("segments.conditions", "conditions")}.
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Segment Creation/Edition Modal */}
      {showModal && (
        <SegmentModal 
          editingSegment={editingSegment} 
          onClose={() => { setShowModal(false); setEditingSegment(null); }} 
          onCreated={() => { 
            setShowModal(false); 
            setEditingSegment(null); 
            showToast(editingSegment ? "Segment updated successfully" : "Segment created successfully"); 
            load(); 
          }} 
          onError={m => showToast(m, "error")} 
        />
      )}
      
      {/* Predefined/Custom Contact list viewer modal */}
      {viewingSegmentContacts && (
        <SegmentContactsModal 
          segment={viewingSegmentContacts} 
          contacts={segmentContactsList} 
          loading={loadingContacts} 
          onClose={() => { setViewingSegmentContacts(null); setSegmentContactsList([]); }} 
        />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function SegmentModal({ editingSegment, onClose, onCreated, onError }) {
  const { t } = useLanguage()
  const [name, setName] = useState(editingSegment?.name || "")
  const [category, setCategory] = useState(editingSegment?.category || "email_marketing")
  const [match, setMatch] = useState(editingSegment?.criteria?.match || "all")
  const [conditions, setConditions] = useState(editingSegment?.criteria?.conditions || [{ field: "status", operator: "equals", value: "subscribed" }])
  const [saving, setSaving] = useState(false)

  // Every field of the contact database (Database -> Contacts field
  // dictionary) can be used: fields stored in `attributes` become
  // attribute:<key> conditions, which the backend already supports.
  const [dictionary, setDictionary] = useState([])
  useEffect(() => {
    brevoContactsApi.listAttributes()
      .then(list => setDictionary(Array.isArray(list) ? list : []))
      .catch(() => {})
  }, [])
  const fieldOptions = useMemo(() => {
    const known = new Set(FIELD_OPTIONS.map(f => f.value))
    const extra = []
    for (const a of dictionary) {
      const key = a.key || a.name
      if (!key || (a.maps_to_column && known.has(a.maps_to_column))) continue
      const value = `attribute:${key}`
      if (known.has(value)) continue
      known.add(value)
      extra.push({ value, label: fieldLabel(a, t), type: a.type, options: Array.isArray(a.options) ? a.options : [] })
    }
    extra.sort((x, y) => x.label.localeCompare(y.label))
    // Fields already used by a saved segment but no longer in the dictionary.
    for (const c of conditions) {
      if (c.field && !known.has(c.field)) { known.add(c.field); extra.push({ value: c.field, label: c.field }) }
    }
    return [...FIELD_OPTIONS, ...extra]
  }, [dictionary, conditions, t])
  const fieldMeta = useMemo(() => Object.fromEntries(fieldOptions.map(f => [f.value, f])), [fieldOptions])
  const operatorsFor = (field) => OPERATORS_BY_FIELD[field] || OPERATORS_BY_TYPE[fieldMeta[field]?.type] || STRING_OPS

  const updateCondition = (idx, patch) => {
    setConditions(prev => prev.map((c, i) => {
      if (i !== idx) return c
      const next = { ...c, ...patch }
      if (patch.field) {
        next.operator = operatorsFor(patch.field)[0].value
        next.value = fieldMeta[patch.field]?.type === "boolean" ? "true" : ""
      }
      return next
    }))
  }
  const addCondition = () => setConditions(prev => [...prev, { field: "status", operator: "equals", value: "subscribed" }])
  const removeCondition = (idx) => setConditions(prev => prev.filter((_, i) => i !== idx))

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim() || conditions.length === 0) return
    setSaving(true)
    try {
      const payload = { name, category, criteria: { match, conditions } }
      if (editingSegment) {
        await brevoSegmentsApi.update(editingSegment.id, payload)
      } else {
        await brevoSegmentsApi.create(payload)
      }
      onCreated()
    } catch (e) { 
      onError(e.message) 
    } finally { 
      setSaving(false) 
    }
  }

  return (
    <Modal title={editingSegment ? t("actions.edit_segment", "Edit Custom Segment") : t("actions.create_segment", "Create Custom Segment")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("segments.segment_name_label", "Segment name *")}</label>
          <input 
            type="text"
            placeholder="e.g. English Speakers"
            value={name} 
            onChange={e => setName(e.target.value)} 
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors"
            autoFocus 
            required 
          />
        </div>

        {/* Category */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.category", "Category")}</label>
            <select 
              value={category} 
              onChange={e => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white outline-none cursor-pointer focus:border-[#2563EB]"
            >
              {CATEGORY_OPTIONS.map(([value, labelOption]) => <option key={value} value={value}>{t("segments.category." + value, labelOption)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("segments.match_logic", "Match logic")}</label>
            <select 
              value={match} 
              onChange={e => setMatch(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white outline-none cursor-pointer focus:border-[#2563EB]"
            >
              <option value="all">{t("segments.match_all", "All conditions (AND)")}</option>
              <option value="any">{t("segments.match_any", "Any condition (OR)")}</option>
            </select>
          </div>
        </div>

        {/* Conditions Builder */}
        <div className="pt-2 border-t border-gray-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">{t("segments.conditions_checklist", "Conditions checklist")}</label>
          <div className="space-y-3">
            {conditions.map((c, idx) => (
              <div key={idx} className="flex gap-2 items-center bg-gray-50/50 border border-gray-150 p-2.5 rounded-lg">
                {/* Field */}
                <select 
                  value={c.field} 
                  onChange={e => updateCondition(idx, { field: e.target.value })}
                  className="flex-1 py-1.5 px-2 border border-gray-200 rounded text-xs bg-white cursor-pointer outline-none focus:border-[#2563EB]"
                >
                  {fieldOptions.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>

                {/* Operator */}
                <select 
                  value={c.operator} 
                  onChange={e => updateCondition(idx, { operator: e.target.value })}
                  className="w-24 py-1.5 px-2 border border-gray-200 rounded text-xs bg-white cursor-pointer outline-none focus:border-[#2563EB]"
                >
                  {operatorsFor(c.field).map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
                </select>

                {/* Value input */}
                {c.field === "status" ? (
                  <select
                    value={c.value}
                    onChange={e => updateCondition(idx, { value: e.target.value })}
                    className="flex-1 py-1.5 px-2 border border-gray-200 rounded text-xs bg-white cursor-pointer outline-none focus:border-[#2563EB]"
                  >
                    <option value="subscribed">{t("form.status.subscribed", "Subscribed")}</option>
                    <option value="unsubscribed">{t("form.status.unsubscribed", "Unsubscribed")}</option>
                  </select>
                ) : c.field === "marketing_opt_in" ? (
                  <select
                    value={c.value}
                    onChange={e => updateCondition(idx, { value: e.target.value })}
                    className="flex-1 py-1.5 px-2 border border-gray-200 rounded text-xs bg-white cursor-pointer outline-none focus:border-[#2563EB]"
                  >
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                ) : ["is_empty", "not_empty"].includes(c.operator) ? null : fieldMeta[c.field]?.type === "boolean" ? (
                  <select
                    value={c.value}
                    onChange={e => updateCondition(idx, { value: e.target.value })}
                    className="flex-1 py-1.5 px-2 border border-gray-200 rounded text-xs bg-white cursor-pointer outline-none focus:border-[#2563EB]"
                  >
                    <option value="true">{t("common.yes", "Yes")}</option>
                    <option value="false">{t("common.no", "No")}</option>
                  </select>
                ) : ["category", "multi"].includes(fieldMeta[c.field]?.type) && fieldMeta[c.field].options.length > 0 ? (
                  <select
                    value={c.value}
                    onChange={e => updateCondition(idx, { value: e.target.value })}
                    className="flex-1 py-1.5 px-2 border border-gray-200 rounded text-xs bg-white cursor-pointer outline-none focus:border-[#2563EB]"
                  >
                    <option value="">{t("segments.choose_value", "Choose...")}</option>
                    {fieldMeta[c.field].options.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input
                    type={["created_at", "consent_at", "unsubscribed_at"].includes(c.field) || fieldMeta[c.field]?.type === "date" ? "date" : "text"}
                    value={c.value}
                    onChange={e => updateCondition(idx, { value: e.target.value })}
                    placeholder={c.field === "tags" ? "e.g. passport_member" : "value..."}
                    className="flex-1 py-1.5 px-2 border border-gray-200 rounded text-xs outline-none focus:border-[#2563EB] bg-white text-gray-800"
                  />
                )}

                {/* Remove item */}
                <button 
                  type="button" 
                  onClick={() => removeCondition(idx)} 
                  className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 cursor-pointer transition-colors"
                >
                  <X size={15} />
                </button>
              </div>
            ))}
          </div>

          <button 
            type="button" 
            onClick={addCondition} 
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#2563EB] hover:text-[#1D4ED8] font-bold p-1 rounded transition-colors cursor-pointer"
          >
            <PlusCircle size={14} />
            <span>{t("actions.add_condition", "Add Condition")}</span>
          </button>
        </div>

        {/* Submit action */}
        <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border border-gray-205 text-gray-700 font-semibold hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
          >
            {t("actions.cancel", "Cancel")}
          </button>
          <button 
            type="submit" 
            disabled={saving} 
            className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? t("actions.saving", "Saving…") : (editingSegment ? t("actions.update", "Update") : t("actions.create", "Create"))}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function SegmentContactsModal({ segment, contacts, loading, onClose }) {
  const { t } = useLanguage()
  return (
    <Modal title={`${t("segments.contacts_in_segment", "Contacts in Segment:")} ${segment.name}`} onClose={onClose}>
      <div className="max-h-[300px] overflow-y-auto pr-1">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">
            <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2"></div>
            <span>{t("actions.loading", "Loading contacts...")}</span>
          </div>
        ) : contacts.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            <Inbox size={24} className="mx-auto text-gray-300 mb-1.5" />
            <span>{t("segments.no_contacts_matched", "No contacts match this segment's criteria.")}</span>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider whitespace-nowrap">
                <th className="py-2.5 px-3">{t("form.name", "Name")}</th>
                <th className="py-2.5 px-3">{t("form.email", "Email")}</th>
                <th className="py-2.5 px-3">{t("form.language", "Language")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium text-gray-700 whitespace-nowrap">
              {contacts.map(c => (
                <tr key={c.id} className="hover:bg-gray-50/40">
                  <td className="py-2 px-3 font-semibold text-gray-800">{[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"}</td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1.5">
                      <Mail size={12} className="text-gray-450" />
                      <span>{c.email}</span>
                    </div>
                  </td>
                  <td className="py-2 px-3 flex items-center gap-1">
                    <Globe size={11} className="text-gray-450" />
                    <span>{c.attributes?.idioma || c.language || "English"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="pt-4 border-t border-gray-100 flex justify-end mt-4">
        <button 
          onClick={onClose} 
          className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
        >
          {t("actions.close", "Close")}
        </button>
      </div>
    </Modal>
  )
}
