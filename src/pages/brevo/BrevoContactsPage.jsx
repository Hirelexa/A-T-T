import { useEffect, useState, useCallback } from "react"
import { 
  Plus, 
  Trash2, 
  X, 
  Edit, 
  Eye, 
  Search, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  List, 
  Info, 
  Tag, 
  Filter,
  CheckCircle,
  XCircle,
  FileText
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoContactsApi } from "../../lib/brevoApi"
import { inquiriesApi } from "../../lib/api"
import { subscribeRealtime } from "../../lib/realtime"

const PAGE_SIZE = 10

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-300 ease-out scale-100" onClick={e => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* Modal Content */}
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

export default function BrevoContactsPage() {
  const { t } = useLanguage()
  const [lists, setLists] = useState([])
  const [contacts, setContacts] = useState([])
  const [contactsTotal, setContactsTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [listFilter, setListFilter] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [showContactModal, setShowContactModal] = useState(false)
  const [editingContact, setEditingContact] = useState(null)
  const [viewingContact, setViewingContact] = useState(null)

  const showToast = (message, type = "success") => { 
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) 
  }

  const loadLists = useCallback(async () => {
    try {
      const l = await brevoContactsApi.listLists()
      setLists(l)
    } catch (e) {
      showToast(e.message || "Failed to load lists", "error")
    }
  }, [])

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
      showToast(e.message || "Failed to load contacts", "error")
    } finally {
      setLoading(false)
    }
  }, [page, listFilter, searchQuery])

  useEffect(() => { loadLists() }, [loadLists])
  useEffect(() => { loadContacts() }, [loadContacts])

  // Live updates: a new "Get in Touch" submission upserts into brevo.contacts
  // as part of the same request, so refresh this list the moment it happens.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "contact.created" || event_type === "contact.updated") {
        loadContacts()
      }
    })
    return unsubscribe
  }, [loadContacts])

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
    if (!window.confirm(`Delete contact ${email || id}?`)) return
    try {
      await brevoContactsApi.remove(id)
      showToast("Contact deleted successfully")
      loadContacts()
    } catch (e) {
      showToast(e.message || "Failed to delete contact", "error")
    }
  }

  const totalPages = Math.max(1, Math.ceil(contactsTotal / PAGE_SIZE))

  return (
    <div className="space-y-6">
      {/* Upper Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("nav.contacts", "Contacts")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("contacts.subtitle", "Manage Brevo subscriber list, sync statuses, and custom client attributes.")}
          </p>
        </div>
        <button 
          onClick={() => setShowContactModal(true)}
          className="inline-flex items-center justify-center gap-2 bg-[#0EA5B7] hover:bg-[#0c8f9f] text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-all hover:shadow-md cursor-pointer self-start sm:self-auto"
        >
          <Plus size={16} /> 
          <span>{t("actions.new_contact", "New Contact")}</span>
        </button>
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
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/10 transition-all bg-gray-50/50"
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

          {/* List and Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-gray-400" />
              <select 
                value={listFilter} 
                onChange={e => { setListFilter(e.target.value); setPage(1); }} 
                className="py-2 pl-3 pr-8 border border-gray-200 rounded-lg text-sm bg-white focus:border-[#0EA5B7] outline-none cursor-pointer"
              >
                <option value="">{t("contacts.all_lists", "All lists")}</option>
                {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>

            {/* Clear Filters Button */}
            {(searchQuery || listFilter) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-semibold text-gray-500 hover:text-[#0EA5B7] px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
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

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto hide-scrollbar">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 whitespace-nowrap">
                <th className="py-4 px-4 w-10">
                  <input type="checkbox" className="rounded border-gray-300 text-[#0EA5B7] focus:ring-[#0EA5B7] cursor-pointer" />
                </th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("form.subscribed", "Subscribed")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("form.email", "Email")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("crm.col.date", "Creation Date")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("contacts.alta_en_lista", "Alta en la BD")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("contacts.tipo_de_cliente", "Tipo de Contacto")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("contacts.bd_newsletter", "BD Newsletter")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("contacts.idioma_ok", "Idioma OK")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("contacts.idioma_language", "Idioma")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("form.phone_number", "Landline Phone")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("form.first_name", "Nombre")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500">{t("form.last_name", "Surname")}</th>
                <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-gray-500 text-right pr-6 w-24">{t("table.actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm whitespace-nowrap">
              {loading ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#0EA5B7] border-t-transparent animate-spin"></div>
                      <span>{t("actions.loading", "Loading contacts...")}</span>
                    </div>
                  </td>
                </tr>
              ) : contacts.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center">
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
                const emailVal = c.email || "—";
                const creationDateVal = c.created_at ? new Date(c.created_at).toLocaleDateString() : "—";
                const altaEnBdVal = c.attributes?.ALTA_EN_LA_BD || c.attributes?.alta_en_lista || "—";
                const tipoDeContactoVal = c.attributes?.TIPO_DE_CONTACTO || c.attributes?.tipo_de_cliente || "—";
                const bdNewsletterVal = c.attributes?.BD_NEWSLETTER || c.attributes?.bd_newsletter || "—";
                const idiomaOkVal = c.attributes?.IDIOMA_OK || "—";
                const idiomaVal = c.attributes?.IDIOMA || c.attributes?.idioma || c.language || "—";
                const landlinePhoneVal = c.attributes?.LANDLINE_PHONE || c.phone || "—";
                const nombreVal = c.first_name || c.attributes?.NOMBRE || "—";
                const surnameVal = c.last_name || c.attributes?.SURNAME || "—";

                return (
                  <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-4">
                      <input type="checkbox" className="rounded border-gray-300 text-[#0EA5B7] focus:ring-[#0EA5B7] cursor-pointer" />
                    </td>
                    <td className="py-4 px-4">
                      {c.status === "subscribed" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-150">
                          Subscribed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-150">
                          Unsubscribed
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 font-semibold text-gray-900">{emailVal}</td>
                    <td className="py-4 px-4 text-gray-600">{creationDateVal}</td>
                    <td className="py-4 px-4 text-gray-600">{altaEnBdVal}</td>
                    <td className="py-4 px-4 text-gray-600">{tipoDeContactoVal}</td>
                    <td className="py-4 px-4 text-gray-600">{bdNewsletterVal}</td>
                    <td className="py-4 px-4 text-gray-600">{idiomaOkVal}</td>
                    <td className="py-4 px-4 text-gray-600">{idiomaVal}</td>
                    <td className="py-4 px-4 text-gray-600">{landlinePhoneVal}</td>
                    <td className="py-4 px-4 text-gray-600">{nombreVal}</td>
                    <td className="py-4 px-4 text-gray-600">{surnameVal}</td>
                    <td className="py-4 px-4 text-right pr-6">
                      <div className="flex justify-end gap-1.5">
                        <button 
                          onClick={() => setViewingContact(c)} 
                          className="p-1.5 rounded-lg text-gray-400 hover:text-[#0EA5B7] hover:bg-teal-50 transition-all cursor-pointer"
                          title="View Details (with Description)"
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          onClick={() => { setEditingContact(c); setShowContactModal(true); }} 
                          className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-all cursor-pointer"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(c.id, c.email)} 
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete"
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
        </div>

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

      {showContactModal && (
        <ContactModal 
          lists={lists} 
          editingContact={editingContact} 
          onClose={() => { setShowContactModal(false); setEditingContact(null); }} 
          onCreated={() => { 
            setShowContactModal(false); 
            setEditingContact(null); 
            showToast(editingContact ? "Contact updated successfully" : "Contact created successfully"); 
            loadContacts(); 
          }} 
          onError={m => showToast(m, "error")} 
        />
      )}
      {viewingContact && (
        <ContactViewModal contact={viewingContact} lists={lists} onClose={() => setViewingContact(null)} />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function ContactModal({ editingContact, lists, onClose, onCreated, onError }) {
  const { t } = useLanguage()
  const [email, setEmail] = useState(editingContact?.email || "")
  const [firstName, setFirstName] = useState(editingContact?.first_name || editingContact?.attributes?.NOMBRE || "")
  const [lastName, setLastName] = useState(editingContact?.last_name || editingContact?.attributes?.SURNAME || "")
  const [phone, setPhone] = useState(editingContact?.phone || editingContact?.attributes?.LANDLINE_PHONE || "")
  const [listIds, setListIds] = useState(editingContact?.list_ids || [])
  const [attrValues, setAttrValues] = useState(editingContact?.attributes || {})
  const [saving, setSaving] = useState(false)

  const toggleList = (id) => setListIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSaving(true)
    try {
      const payload = {
        email, 
        first_name: firstName || undefined, 
        last_name: lastName || undefined, 
        phone: phone || undefined,
        list_ids: listIds, 
        attributes: attrValues,
      }
      if (editingContact) {
        await brevoContactsApi.update(editingContact.id, payload)
      } else {
        await brevoContactsApi.create(payload)
      }
      onCreated()
    } catch (e) { 
      onError(e.message) 
    } finally { 
      setSaving(false) 
    }
  }

  return (
    <Modal title={editingContact ? t("actions.edit_contact", "Edit Contact") : t("actions.create_contact", "Create Contact")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.email_address", "Email address *")}</label>
          <input 
            type="email" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
            placeholder="name@company.com"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/10 transition-colors"
            autoFocus 
            required 
          />
        </div>

        {/* Name Fields */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.first_name", "First name")}</label>
            <input 
              type="text"
              value={firstName} 
              onChange={e => setFirstName(e.target.value)} 
              placeholder="John"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/10 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.last_name", "Last name")}</label>
            <input 
              type="text"
              value={lastName} 
              onChange={e => setLastName(e.target.value)} 
              placeholder="Doe"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/10 transition-colors"
            />
          </div>
        </div>

        {/* Phone Field */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.phone_number", "Phone number")}</label>
          <input 
            type="tel"
            value={phone} 
            onChange={e => setPhone(e.target.value)} 
            placeholder="+1 555 123 4567"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#0EA5B7] focus:ring-2 focus:ring-[#0EA5B7]/10 transition-colors"
          />
        </div>

        {/* Custom Attributes Divider */}
        <div className="pt-2 border-t border-gray-150">
          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Info size={14} className="text-gray-400" />
            <span>{t("contacts.custom_attributes", "Custom attributes")}</span>
          </h4>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">{t("contacts.city_preference", "City / Preference")}</label>
              <input 
                type="text"
                placeholder="e.g. Barcelona"
                value={attrValues.city || ""} 
                onChange={e => setAttrValues(prev => ({ ...prev, city: e.target.value }))} 
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">{t("contacts.description_message", "Description (Message)")}</label>
              <input 
                type="text"
                placeholder="Details"
                value={attrValues.description || attrValues.DESCRIPCION || ""} 
                onChange={e => setAttrValues(prev => ({ ...prev, description: e.target.value, DESCRIPCION: e.target.value }))} 
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">{t("contacts.alta_en_lista", "Alta en Lista (Source)")}</label>
              <input 
                type="text"
                placeholder="Opt-in source"
                value={attrValues.alta_en_lista || attrValues.ALTA_EN_LA_BD || ""} 
                onChange={e => setAttrValues(prev => ({ ...prev, alta_en_lista: e.target.value, ALTA_EN_LA_BD: e.target.value }))} 
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">{t("contacts.tipo_de_cliente", "Tipo de Cliente (Type)")}</label>
              <input 
                type="text"
                placeholder="Client Category"
                value={attrValues.tipo_de_cliente || attrValues.TIPO_DE_CONTACTO || ""} 
                onChange={e => setAttrValues(prev => ({ ...prev, tipo_de_cliente: e.target.value, TIPO_DE_CONTACTO: e.target.value }))} 
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">{t("contacts.bd_newsletter", "BD Newsletter")}</label>
              <input 
                type="text"
                placeholder="Updates List"
                value={attrValues.bd_newsletter || attrValues.BD_NEWSLETTER || ""} 
                onChange={e => setAttrValues(prev => ({ ...prev, bd_newsletter: e.target.value, BD_NEWSLETTER: e.target.value }))} 
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">{t("contacts.idioma_language", "Idioma (Language)")}</label>
              <input 
                type="text"
                placeholder="Language"
                value={attrValues.idioma || attrValues.IDIOMA || ""} 
                onChange={e => setAttrValues(prev => ({ ...prev, idioma: e.target.value, IDIOMA: e.target.value }))} 
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Lists Checkbox Checklist */}
        {lists.length > 0 && (
          <div className="pt-2 border-t border-gray-150">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">{t("contacts.subscribe_to_lists", "Subscribe to Lists")}</label>
            <div className="flex flex-col gap-2 max-h-[120px] overflow-y-auto pr-1">
              {lists.map(l => (
                <label key={l.id} className="flex items-center gap-2 px-3 py-2 border border-gray-150 rounded-lg hover:bg-gray-50 transition-colors text-xs font-semibold text-gray-700 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={listIds.includes(l.id)} 
                    onChange={() => toggleList(l.id)} 
                    className="rounded border-gray-300 text-[#0EA5B7] focus:ring-[#0EA5B7] cursor-pointer"
                  />
                  <span>{l.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            {t("actions.cancel", "Cancel")}
          </button>
          <button 
            type="submit" 
            disabled={saving} 
            className="px-5 py-2 bg-[#0EA5B7] hover:bg-[#0c8f9f] text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {saving ? t("actions.saving", "Saving...") : (editingContact ? t("actions.save", "Save") : t("actions.create", "Create"))}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function ContactViewModal({ contact, lists, onClose }) {
  const contactLists = lists.filter(l => contact.list_ids?.includes(l.id))

  const [externalData, setExternalData] = useState(null)
  const [editingExternal, setEditingExternal] = useState(false)
  const [externalForm, setExternalForm] = useState({})
  const [savingExternal, setSavingExternal] = useState(false)
  const [linkedInquiries, setLinkedInquiries] = useState([])
  const [loadingInquiries, setLoadingInquiries] = useState(true)

  useEffect(() => {
    brevoContactsApi.getExternalData(contact.id).then(d => {
      setExternalData(d)
      setExternalForm({
        passport_number: d?.passport_number || "",
        passport_expiry: d?.passport_expiry || "",
        nationality: d?.nationality || "",
        document_type: d?.document_type || "",
        notes: d?.notes || "",
      })
    }).catch(() => {})

    setLoadingInquiries(true)
    inquiriesApi.byContact(contact.id).then(setLinkedInquiries).catch(() => setLinkedInquiries([])).finally(() => setLoadingInquiries(false))
  }, [contact.id])

  const saveExternalData = async () => {
    setSavingExternal(true)
    try {
      const saved = await brevoContactsApi.updateExternalData(contact.id, externalForm)
      setExternalData(saved)
      setEditingExternal(false)
    } catch (e) {
      // stays in edit mode so the admin can retry
    } finally {
      setSavingExternal(false)
    }
  }

  // Format Name safely
  const firstName = contact.first_name || contact.attributes?.NOMBRE || ""
  const lastName = contact.last_name || contact.attributes?.SURNAME || ""
  const fullName = [firstName, lastName].filter(Boolean).join(" ") || "Unnamed Contact"

  // Get single initials
  const getInitials = () => {
    if (firstName && lastName) return `${firstName[0]}${lastName[0]}`.toUpperCase()
    if (firstName) return firstName[0].toUpperCase()
    if (contact.email) return contact.email[0].toUpperCase()
    return "C"
  }

  return (
    <Modal title="Contact Details" onClose={onClose}>
      <div className="space-y-5 text-sm">
        {/* Contact profile block */}
        <div className="flex items-center gap-3.5 bg-gray-50 border border-gray-150 rounded-xl p-4">
          <div className="w-12 h-12 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center font-bold text-teal-700 text-sm shadow-sm shrink-0">
            {getInitials()}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-gray-900 text-base truncate">{fullName}</div>
            <div className="text-gray-500 text-xs break-all mt-0.5">{contact.email}</div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">Status</span>
            {contact.status === "subscribed" ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-150">
                Subscribed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-150">
                Unsubscribed
              </span>
            )}
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">Phone</span>
            <div className="font-medium text-gray-800">{contact.phone || contact.attributes?.LANDLINE_PHONE || "—"}</div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">Creation Date</span>
            <div className="font-medium text-gray-800">{contact.created_at ? new Date(contact.created_at).toLocaleDateString() : "—"}</div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">Contact ID</span>
            <div className="font-mono text-xs text-gray-800 break-all select-all">{contact.id}</div>
          </div>
        </div>

        {/* Assigned Lists */}
        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-2">Assigned Lists</span>
          {contactLists.length === 0 ? (
            <div className="text-xs text-gray-400 italic">No lists assigned</div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {contactLists.map(l => (
                <span key={l.id} className="bg-blue-50 text-blue-700 text-[11px] px-2 py-0.5 rounded font-semibold border border-blue-100 flex items-center gap-1">
                  <Tag size={10} />
                  <span>{l.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Custom Attributes definition grid */}
        <div className="pt-4 border-t border-gray-100">
          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <FileText size={14} className="text-gray-400" />
            <span>Custom attributes details</span>
          </h4>
          <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-3 divide-y divide-gray-100 font-medium">
            <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
              <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">City Preference</span>
              <span className="text-gray-800">{contact.attributes?.city || "—"}</span>
            </div>
            <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
              <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Description (Message)</span>
              <span className="text-gray-800 break-words max-w-[240px] whitespace-pre-wrap">{contact.attributes?.DESCRIPCION || contact.attributes?.description || "—"}</span>
            </div>
            <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
              <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Opt-in Source</span>
              <span className="text-gray-800">{contact.attributes?.ALTA_EN_LA_BD || contact.attributes?.alta_en_lista || "—"}</span>
            </div>
            <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
              <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Client Type</span>
              <span className="text-gray-800">{contact.attributes?.TIPO_DE_CONTACTO || contact.attributes?.tipo_de_cliente || "—"}</span>
            </div>
            <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
              <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">BD Newsletter</span>
              <span className="text-gray-800">{contact.attributes?.BD_NEWSLETTER || contact.attributes?.bd_newsletter || "—"}</span>
            </div>
            <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
              <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Language Preference</span>
              <span className="text-gray-800">{contact.attributes?.IDIOMA || contact.attributes?.idioma || contact.language || "—"}</span>
            </div>
          </div>
        </div>

        {/* External / Travel Documents — admin-entered, e.g. passport info */}
        <div className="pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
              <FileText size={14} className="text-gray-400" />
              <span>External / Travel Documents</span>
            </h4>
            {!editingExternal && (
              <button
                onClick={() => setEditingExternal(true)}
                className="text-[11px] font-bold text-[#0EA5B7] hover:text-[#0c8f9f] cursor-pointer"
              >
                {externalData ? "Edit" : "Add"}
              </button>
            )}
          </div>

          {editingExternal ? (
            <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <input type="text" placeholder="Passport number" value={externalForm.passport_number}
                  onChange={e => setExternalForm(f => ({ ...f, passport_number: e.target.value }))}
                  className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7]" />
                <input type="text" placeholder="Passport expiry (YYYY-MM-DD)" value={externalForm.passport_expiry}
                  onChange={e => setExternalForm(f => ({ ...f, passport_expiry: e.target.value }))}
                  className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7]" />
                <input type="text" placeholder="Nationality" value={externalForm.nationality}
                  onChange={e => setExternalForm(f => ({ ...f, nationality: e.target.value }))}
                  className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7]" />
                <input type="text" placeholder="Document type" value={externalForm.document_type}
                  onChange={e => setExternalForm(f => ({ ...f, document_type: e.target.value }))}
                  className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7]" />
              </div>
              <textarea placeholder="Notes" value={externalForm.notes}
                onChange={e => setExternalForm(f => ({ ...f, notes: e.target.value }))}
                rows={2}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#0EA5B7] resize-none" />
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={() => setEditingExternal(false)} className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer">Cancel</button>
                <button onClick={saveExternalData} disabled={savingExternal} className="px-3 py-1.5 bg-[#0EA5B7] text-white text-xs font-semibold rounded-lg hover:bg-[#0c8f9f] disabled:opacity-60 cursor-pointer">
                  {savingExternal ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          ) : externalData ? (
            <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-3 divide-y divide-gray-100 font-medium">
              <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Passport Number</span>
                <span className="text-gray-800">{externalData.passport_number || "—"}</span>
              </div>
              <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Passport Expiry</span>
                <span className="text-gray-800">{externalData.passport_expiry || "—"}</span>
              </div>
              <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Nationality</span>
                <span className="text-gray-800">{externalData.nationality || "—"}</span>
              </div>
              <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Document Type</span>
                <span className="text-gray-800">{externalData.document_type || "—"}</span>
              </div>
              <div className="grid grid-cols-[1.2fr_1.8fr] py-2">
                <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">Notes</span>
                <span className="text-gray-800 break-words whitespace-pre-wrap">{externalData.notes || "—"}</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-gray-400 italic">No external data on file</div>
          )}
        </div>

        {/* Inquiries linked to this contact */}
        <div className="pt-4 border-t border-gray-100">
          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Mail size={14} className="text-gray-400" />
            <span>Inquiries from this contact</span>
          </h4>
          {loadingInquiries ? (
            <div className="text-xs text-gray-400 italic">Loading…</div>
          ) : linkedInquiries.length === 0 ? (
            <div className="text-xs text-gray-400 italic">No linked inquiries</div>
          ) : (
            <ul className="divide-y divide-gray-100 bg-gray-50/50 border border-gray-150 rounded-xl overflow-hidden">
              {linkedInquiries.map(i => (
                <li key={i.id} className="px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-gray-800">{i.formType || i.source}</div>
                    <div className="text-[11px] text-gray-500 truncate max-w-[280px]">{i.message}</div>
                  </div>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap">{i.createdAt ? new Date(i.createdAt).toLocaleDateString() : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Modal footer Close */}
        <div className="pt-3 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}
