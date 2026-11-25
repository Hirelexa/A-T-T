import { useEffect, useState, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  Plus,
  Trash2,
  Edit,
  Eye,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Upload,
  SlidersHorizontal
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoContactsApi } from "../../lib/brevoApi"
import { usersApi } from "../../lib/api"
import { subscribeRealtime } from "../../lib/realtime"
import PdfImportModal from "./PdfImportModal"
import { formatDate } from "../../utils/dates"
import ContactDetailView from "./contacts/ContactDetailView"
import ContactFormModal from "./contacts/ContactFormModal"
import ColumnPicker from "./contacts/ColumnPicker"
import ManageFieldsModal from "./contacts/ManageFieldsModal"
import HorizontalScroll from "./contacts/HorizontalScroll"
import {
  DEFAULT_VISIBLE_COLUMNS, LEGACY_COLUMNS, PREFERENCE_KEY,
  contactAge, fieldKey, fieldLabel, formatFieldValue, isEmpty, normalizeFields,
  resolveFieldValue, toList,
} from "./contacts/contactFields"

const PAGE_SIZE = 10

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

const cellText = (text, wide = false) => (
  <span className={`block truncate ${wide ? "max-w-[280px]" : "max-w-[200px]"}`} title={text}>{text}</span>
)

function renderFieldCell(field, contact, t) {
  const key = fieldKey(field)
  if (key === "marketing_opt_in") {
    if (contact.marketing_opt_in === undefined || contact.marketing_opt_in === null) return "—"
    return contact.marketing_opt_in ? t("common.yes", "Yes") : t("common.no", "No")
  }
  const v = resolveFieldValue(contact, field)
  if (isEmpty(v)) return "—"
  if (field.type === "multi") {
    const list = toList(v)
    const shown = list.slice(0, 3)
    return (
      <span className="inline-flex items-center gap-1" title={list.join(", ")}>
        {shown.map(x => (
          <span key={x} className="bg-blue-50 text-blue-700 text-[11px] px-1.5 py-0.5 rounded font-semibold border border-blue-100">{x}</span>
        ))}
        {list.length > shown.length && <span className="text-[11px] text-gray-400 font-semibold">+{list.length - shown.length}</span>}
      </span>
    )
  }
  return cellText(formatFieldValue(field, v, t) || "—", key === "address")
}

export default function BrevoContactsPage({ contactId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [lists, setLists] = useState([])
  const [contacts, setContacts] = useState([])
  const [contactsTotal, setContactsTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [listFilter, setListFilter] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [formContact, setFormContact] = useState(undefined) // undefined = closed, null = new, object = edit
  const [viewingContact, setViewingContact] = useState(null)
  const [showImportModal, setShowImportModal] = useState(false)
  const [showManageFields, setShowManageFields] = useState(false)

  // Field dictionary (GET /contacts/attributes); falls back to the standard fields.
  const [fields, setFields] = useState(() => normalizeFields([]))
  // Visible column keys, saved per user under preferences.contactsColumns.
  const [visibleColumns, setVisibleColumns] = useState(DEFAULT_VISIBLE_COLUMNS)
  const [columnsError, setColumnsError] = useState("")

  const showToast = (message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    brevoContactsApi.listAttributes()
      .then(list => setFields(normalizeFields(list)))
      .catch(() => {})
    usersApi.getMyPreferences()
      .then(prefs => {
        const saved = prefs?.[PREFERENCE_KEY]
        if (Array.isArray(saved)) setVisibleColumns(saved.filter(k => typeof k === "string"))
      })
      .catch(() => {})
  }, [])

  const loadLists = useCallback(async () => {
    try {
      const l = await brevoContactsApi.listLists()
      setLists(l)
    } catch (e) {
      showToast(e.message || t("contacts.lists_failed", "Failed to load lists"), "error")
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadContacts = useCallback(async () => {
    setLoading(true)
    try {
      const skip = (page - 1) * PAGE_SIZE
      const params = { skip, limit: PAGE_SIZE }
      if (listFilter) params.list_id = listFilter
      if (searchQuery) params.search = searchQuery
      const res = await brevoContactsApi.list(params)
      setContacts(res.items)
      setContactsTotal(res.total)
    } catch (e) {
      showToast(e.message || t("contacts.load_failed", "Failed to load contacts"), "error")
    } finally {
      setLoading(false)
    }
  }, [page, listFilter, searchQuery]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load the contact shown in the detail view (/brevo/contacts/:id)
  useEffect(() => {
    if (contactId) {
      setViewingContact(null)
      brevoContactsApi.get(contactId)
        .then(data => setViewingContact(data))
        .catch(err => {
          showToast(`${t("contacts.load_one_failed", "Failed to load contact")}: ${err.message}`, "error")
          navigate("/brevo/contacts")
        })
    } else {
      setViewingContact(null)
    }
  }, [contactId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadLists() }, [loadLists])
  useEffect(() => { loadContacts() }, [loadContacts])

  // Live updates: a new "Get in Touch" submission upserts into the contacts
  // table as part of the same request, so refresh this list the moment it happens.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "contact.created" || event_type === "contact.updated") {
        loadContacts()
      }
    })
    return unsubscribe
  }, [loadContacts])

  // ── Columns ──────────────────────────────────────────
  const allColumns = useMemo(() => {
    const cols = []
    for (const f of fields) {
      cols.push({
        key: fieldKey(f),
        label: fieldLabel(f, t),
        group: f.field_group || "custom",
        render: (c) => renderFieldCell(f, c, t),
      })
      if (fieldKey(f) === "date_of_birth") {
        cols.push({
          key: "age",
          label: t("contacts.age", "Age"),
          group: f.field_group || "identity",
          render: (c) => contactAge(c, fields) ?? "—",
        })
      }
    }
    cols.push(
      {
        key: "status", label: t("form.subscribed", "Subscribed"), group: "record",
        render: (c) => c.status === "subscribed" ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-150">
            {t("contacts.subscribed", "Subscribed")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-150">
            {t("contacts.unsubscribed", "Unsubscribed")}
          </span>
        ),
      },
      { key: "created_at", label: t("crm.col.date", "Created Date"), group: "record", render: (c) => c.created_at ? formatDate(c.created_at) : "—" },
      { key: "updated_at", label: t("contacts.updated_at", "Last updated"), group: "record", render: (c) => c.updated_at ? formatDate(c.updated_at) : "—" },
      { key: "tags", label: t("contacts.tags", "Tags"), group: "record", render: (c) => (Array.isArray(c.tags) && c.tags.length) ? cellText(c.tags.join(", ")) : "—" },
    )
    for (const l of LEGACY_COLUMNS) {
      cols.push({
        key: `legacy:${l.key}`,
        label: l.labelKey ? t(l.labelKey, l.label) : l.label,
        group: "legacy",
        render: (c) => {
          const attrs = c.attributes || {}
          const hit = l.attrs.find(a => !isEmpty(attrs[a]))
          const v = hit ? attrs[hit] : null
          return isEmpty(v) ? "—" : cellText(Array.isArray(v) ? v.join(", ") : String(v), l.key === "DESCRIPCION")
        },
      })
    }
    return cols
  }, [fields, t])

  const shownColumns = useMemo(() => {
    const order = (key) => {
      const i = DEFAULT_VISIBLE_COLUMNS.indexOf(key)
      return i >= 0 ? i : 100 + allColumns.findIndex(c => c.key === key)
    }
    return allColumns
      .filter(c => visibleColumns.includes(c.key))
      .sort((a, b) => order(a.key) - order(b.key))
  }, [allColumns, visibleColumns])

  const saveColumns = (next) => {
    setVisibleColumns(next)
    setColumnsError("")
    usersApi.saveMyPreferences({ [PREFERENCE_KEY]: next })
      .catch(e => setColumnsError(`${t("contacts.columns_save_failed", "Your column choice could not be saved")}: ${e.message}`))
  }
  const resetColumns = () => {
    setVisibleColumns(DEFAULT_VISIBLE_COLUMNS)
    setColumnsError("")
    usersApi.saveMyPreferences({ [PREFERENCE_KEY]: null })
      .catch(e => setColumnsError(`${t("contacts.columns_save_failed", "Your column choice could not be saved")}: ${e.message}`))
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setSearchQuery(searchInput)
    setPage(1)
  }

  const handleClearFilters = () => {
    setSearchInput("")
    setSearchQuery("")
    setListFilter("")
    setPage(1)
  }

  const handleDelete = async (id, email) => {
    if (!window.confirm(`${t("contacts.delete_confirm", "Delete contact")} ${email || id}?`)) return
    try {
      await brevoContactsApi.remove(id)
      showToast(t("contacts.deleted", "Contact deleted successfully"))
      loadContacts()
    } catch (e) {
      showToast(e.message || t("contacts.delete_failed", "Failed to delete contact"), "error")
    }
  }

  const totalPages = Math.max(1, Math.ceil(contactsTotal / PAGE_SIZE))
  const colSpan = shownColumns.length + 2

  if (contactId) {
    if (!viewingContact) {
      return (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-gray-400">
          <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin"></div>
          <span>{t("actions.loading", "Loading...")}</span>
          <Toast toast={toast} />
        </div>
      )
    }
    return (
      <ContactDetailView
        key={viewingContact.id}
        contact={viewingContact}
        fields={fields}
        lists={lists}
        onContactChange={(updated) => { if (updated) setViewingContact(updated) }}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Upper Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("nav.contacts", "Contacts")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("contacts.subtitle", "Manage your contacts database: contact details, subscriptions and custom fields.")}
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-50 border border-gray-250 text-gray-700 px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Upload size={16} className="text-[#2563EB]" />
            <span>{t("actions.import_contacts", "Import (PDF)")}</span>
          </button>
          <button
            type="button"
            onClick={() => setFormContact(null)}
            className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-all hover:shadow-md cursor-pointer"
          >
            <Plus size={16} />
            <span>{t("actions.new_contact", "New Contact")}</span>
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-white rounded-xl border border-gray-200/80 p-5 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={t("contacts.search_placeholder", "Search by name or email...")}
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-all bg-gray-50/50"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => { setSearchInput(""); setSearchQuery(""); setPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
              >
                {t("actions.clear", "Clear")}
              </button>
            )}
          </div>

          {/* List, columns and actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-gray-400" />
              <select
                value={listFilter}
                onChange={e => { setListFilter(e.target.value); setPage(1); }}
                className="py-2 pl-3 pr-8 border border-gray-200 rounded-lg text-sm bg-white focus:border-[#2563EB] outline-none cursor-pointer"
              >
                <option value="">{t("contacts.all_lists", "All lists")}</option>
                {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>

            <ColumnPicker
              columns={allColumns}
              visible={visibleColumns}
              onChange={saveColumns}
              onReset={resetColumns}
              error={columnsError}
              t={t}
            />

            <button
              type="button"
              onClick={() => setShowManageFields(true)}
              className="inline-flex items-center gap-2 py-2 px-3 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 cursor-pointer"
            >
              <SlidersHorizontal size={14} className="text-gray-400" />
              <span>{t("contacts.manage_fields", "Manage fields")}</span>
            </button>

            {(searchQuery || listFilter) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-semibold text-gray-500 hover:text-[#2563EB] px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
              >
                {t("actions.reset_filters", "Reset Filters")}
              </button>
            )}

            <button
              type="submit"
              className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors cursor-pointer"
            >
              {t("actions.search", "Search")}
            </button>
          </div>
        </form>
      </div>

      {/* Main Table Card. The card itself is not overflow-hidden; the scroll
          wrapper only rounds the top corners, and both horizontal scrollbars
          (above and below the table) live inside it, so nothing is cut off. */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm">
        <HorizontalScroll className="rounded-t-xl overflow-hidden">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 whitespace-nowrap">
                <th className="sticky left-0 top-0 bg-gray-50 z-30 py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-700 border-r border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                  {t("contacts.col.contact", "Contact")}
                </th>
                {shownColumns.map(col => (
                  <th key={col.key} className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{col.label}</th>
                ))}
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500 text-right pr-6 w-24">{t("table.actions", "ACTIONS")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm whitespace-nowrap">
              {loading ? (
                <tr>
                  <td colSpan={colSpan} className="py-12 text-center text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin"></div>
                      <span>{t("actions.loading", "Loading contacts...")}</span>
                    </div>
                  </td>
                </tr>
              ) : contacts.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="py-16 text-center">
                    <div className="max-w-md mx-auto flex flex-col items-center">
                      <span className="text-3xl mb-2">👤</span>
                      <h4 className="font-semibold text-gray-900">{t("contacts.no_found", "No contacts found")}</h4>
                      <p className="text-xs text-gray-500 mt-1">
                        {t("contacts.no_found_desc", "Try modifying your search queries or list filters.")}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : contacts.map(c => {
                const nameFields = ["first_name", "last_name"].map(k => fields.find(f => fieldKey(f) === k) || { key: k, maps_to_column: k })
                const contactDisplayName = nameFields.map(f => resolveFieldValue(c, f)).filter(v => !isEmpty(v)).join(" ")
                  || c.email?.split("@")[0] || t("contacts.col.contact", "Contact")

                return (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="sticky left-0 bg-white group-hover:bg-gray-50 z-10 py-4 px-4 border-r border-gray-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                      <button
                        type="button"
                        onClick={() => navigate(`/brevo/contacts/${c.id}`)}
                        className="block font-bold text-gray-900 text-xs sm:text-sm truncate max-w-[180px] text-left hover:text-[#2563EB] cursor-pointer"
                        title={contactDisplayName}
                      >
                        {contactDisplayName}
                      </button>
                    </td>
                    {shownColumns.map(col => (
                      <td key={col.key} className={`py-4 px-4 ${col.key === "email" ? "font-semibold text-gray-900" : "text-gray-600"}`}>
                        {col.render(c)}
                      </td>
                    ))}
                    <td className="py-4 px-4 text-right pr-6">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/brevo/contacts/${c.id}`)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-[#2563EB] hover:bg-teal-50 transition-all cursor-pointer"
                          title={t("actions.view", "View")}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormContact(c)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-[#2563EB] hover:bg-blue-50 transition-all cursor-pointer"
                          title={t("actions.edit", "Edit")}
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id, c.email)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          title={t("actions.delete", "Delete")}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </HorizontalScroll>

        {/* Pagination Footer */}
        <div className="border-t border-gray-100 px-6 py-4 flex items-center justify-between flex-wrap gap-4 text-sm text-gray-500">
          <span>
            {contactsTotal === 0 ? t("contacts.no_contacts", "0 contacts") : `${t("actions.showing", "Showing")} ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, contactsTotal)} ${t("actions.of", "of")} ${contactsTotal}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
            >
              {t("actions.prev", "Prev")}
            </button>
            <span className="text-gray-700 font-semibold px-2">{page} / {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-3.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
            >
              {t("actions.next", "Next")}
            </button>
          </div>
        </div>
      </div>

      {formContact !== undefined && (
        <ContactFormModal
          contact={formContact}
          fields={fields}
          lists={lists}
          onClose={() => setFormContact(undefined)}
          onSaved={(_saved, isNew) => {
            setFormContact(undefined)
            showToast(isNew ? t("contacts.created", "Contact created successfully") : t("contacts.updated", "Contact updated successfully"))
            loadContacts()
          }}
        />
      )}

      {showManageFields && (
        <ManageFieldsModal
          fields={fields}
          onClose={() => setShowManageFields(false)}
          onChanged={list => setFields(normalizeFields(list))}
        />
      )}

      <PdfImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        title={t("contacts.import_title", "Import Contacts from PDF")}
        subtitle={t("contacts.import_subtitle", "Select or drag and drop a PDF document to import contacts into your database.")}
        targetType="contacts"
        onImportSuccess={() => {
          loadContacts()
          showToast(t("contacts.import_success", "Contacts successfully imported from PDF!"))
        }}
      />

      <Toast toast={toast} />
    </div>
  )
}
