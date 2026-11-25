import { useEffect, useState, useCallback } from "react"
import {
  Plus,
  Trash2,
  X,
  Edit,
  Eye,
  Folder,
  List,
  Users,
  Mail,
  Phone,
  Info,
  CheckCircle,
  XCircle,
  FolderOpen,
  UserPlus,
  Filter,
  Search,
  HelpCircle,
  ChevronDown
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoContactsApi } from "../../lib/brevoApi"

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

export default function BrevoContactsListsPage() {
  const { t } = useLanguage()
  const [folders, setFolders] = useState([])
  const [lists, setLists] = useState([])
  const [toast, setToast] = useState(null)

  const [showFolderModal, setShowFolderModal] = useState(false)
  const [showListModal, setShowListModal] = useState(false)
  const [editingFolder, setEditingFolder] = useState(null)
  const [editingList, setEditingList] = useState(null)
  
  // List contacts detail viewer state
  const [viewingListContacts, setViewingListContacts] = useState(null)
  const [listContacts, setListContacts] = useState([])
  const [loadingListContacts, setLoadingListContacts] = useState(false)

  // Filter & bulk-add contacts to a list
  const [filterAddList, setFilterAddList] = useState(null)

  // "What are Lists?" help box (open by default until the user closes it)
  const [showHelp, setShowHelp] = useState(() => {
    try { return localStorage.getItem("lists.help_collapsed") !== "1" } catch { return true }
  })
  const toggleHelp = () => {
    setShowHelp(prev => {
      try { localStorage.setItem("lists.help_collapsed", prev ? "1" : "0") } catch { /* ignore */ }
      return !prev
    })
  }

  const showToast = (message, type = "success") => { 
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) 
  }

  const loadData = useCallback(async () => {
    try {
      const [f, l] = await Promise.all([
        brevoContactsApi.listFolders(),
        brevoContactsApi.listLists(),
      ])
      setFolders(f)
      setLists(l)
    } catch (e) {
      showToast(e.message || "Failed to load CRM data", "error")
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const handleDeleteFolder = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete folder "${name}"?`)) return
    try {
      await brevoContactsApi.deleteFolder(id)
      showToast("Folder deleted successfully")
      loadData()
    } catch (e) {
      showToast(e.message || "Failed to delete folder", "error")
    }
  }

  const handleDeleteList = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete list "${name}"?`)) return
    try {
      await brevoContactsApi.deleteList(id)
      showToast("List deleted successfully")
      loadData()
    } catch (e) {
      showToast(e.message || "Failed to delete list", "error")
    }
  }

  const handleOpenListContacts = async (list) => {
    setViewingListContacts(list)
    setLoadingListContacts(true)
    try {
      const res = await brevoContactsApi.list({ list_id: list.id, limit: 100 })
      setListContacts(res.items || [])
    } catch (err) {
      showToast(err.message || "Failed to fetch list contacts", "error")
      setListContacts([])
    } finally {
      setLoadingListContacts(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("contacts_lists.title", "Contacts & Lists")}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {t("contacts_lists.lists_subtitle", "A List is a group of contacts that you control. Use it as the audience of an email campaign or to start an automation. Folders only help you organise lists.")}
        </p>
      </div>

      {/* What are Lists? */}
      <div className="bg-blue-50/60 border border-blue-100 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={toggleHelp}
          className="w-full flex items-center justify-between px-5 py-3 text-left cursor-pointer"
          aria-expanded={showHelp}
        >
          <span className="inline-flex items-center gap-2 text-sm font-bold text-blue-900">
            <HelpCircle size={16} className="text-blue-600" />
            {t("contacts_lists.help_title", "What are Lists?")}
          </span>
          <ChevronDown size={16} className={`text-blue-700 transition-transform ${showHelp ? "rotate-180" : ""}`} />
        </button>
        {showHelp && (
          <div className="px-5 pb-4 text-sm text-blue-950/80 space-y-2">
            <p>
              <strong>{t("contacts_lists.help_list_label", "A List")}</strong>{" "}
              {t("contacts_lists.help_list", "is a fixed group of contacts that you control. A contact stays in a list until it is removed.")}
            </p>
            <div>
              <strong>{t("contacts_lists.help_join_label", "How contacts join a list:")}</strong>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                <li>{t("contacts_lists.help_join_manual", "Manually: from the list (\"Filter & Add Contacts\") or from a contact's page.")}</li>
                <li>{t("contacts_lists.help_join_inquiry", "Automatically, by inquiry type: new website inquiries of the types mapped to the list are added to it.")}</li>
                <li>{t("contacts_lists.help_join_forms", "From public sign-up forms that add people to the list.")}</li>
                <li>{t("contacts_lists.help_join_automation", "By automations, with an \"Add to list\" step.")}</li>
              </ul>
            </div>
            <div>
              <strong>{t("contacts_lists.help_use_label", "What lists are used for:")}</strong>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                <li>{t("contacts_lists.help_use_campaign", "As the audience of an email campaign (only contacts who agreed to receive marketing get it).")}</li>
                <li>{t("contacts_lists.help_use_automation", "As an automation trigger: \"contact added to list\" can start a workflow.")}</li>
              </ul>
            </div>
            <p>
              <strong>{t("contacts_lists.help_segment_label", "A Segment")}</strong>{" "}
              {t("contacts_lists.help_segment", "is different: it is a rule (for example \"speaks French\"). Nobody is added by hand; the matching contacts are recalculated every time a campaign is sent.")}
            </p>
          </div>
        )}
      </div>

      {/* Lists Table Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
          <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
            <List size={16} className="text-teal-600" />
            <span>{t("nav.lists", "Lists")}</span>
          </h2>
          <button 
            onClick={() => setShowListModal(true)}
            className="inline-flex items-center gap-1 text-[#2563EB] hover:text-[#1D4ED8] text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>{t("contacts_lists.add_list", "Add List")}</span>
          </button>
        </div>

        <div className="overflow-hidden">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-gray-50/40 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-400">
                <th className="py-3 px-5">{t("form.name", "Name")}</th>
                <th className="py-3 px-5">{t("contacts_lists.folder", "Folder")}</th>
                <th className="py-3 px-5">{t("nav.contacts", "Contacts")}</th>
                <th className="py-3 px-5 text-right pr-6 w-24">{t("table.actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150/40 text-sm">
              {lists.map(l => (
                <tr key={l.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-3.5 px-5">
                    <button 
                      onClick={() => handleOpenListContacts(l)} 
                      className="text-[#2563EB] hover:underline font-bold text-left cursor-pointer"
                      title="View list contacts"
                    >
                      {l.name}
                    </button>
                  </td>
                  <td className="py-3.5 px-5 text-gray-600">
                    {folders.find(f => f.id === l.folder_id)?.name ? (
                      <span className="inline-flex items-center gap-1 bg-gray-50 border border-gray-150 px-2 py-0.5 rounded text-xs text-gray-500 font-semibold">
                        <Folder size={11} className="text-gray-400" />
                        <span>{folders.find(f => f.id === l.folder_id)?.name}</span>
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-gray-600 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Users size={13} className="text-gray-400" />
                      <span>{l.contact_count}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right pr-6">
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenListContacts(l)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#2563EB] hover:bg-teal-50 transition-all cursor-pointer"
                        title="View Members"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => setFilterAddList(l)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#2563EB] hover:bg-teal-50 transition-all cursor-pointer"
                        title="Filter & Add Contacts"
                      >
                        <UserPlus size={15} />
                      </button>
                      <button
                        onClick={() => { setEditingList(l); setShowListModal(true); }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-all cursor-pointer"
                        title="Edit List"
                      >
                        <Edit size={15} />
                      </button>
                      <button 
                        onClick={() => handleDeleteList(l.id, l.name)} 
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#EF4444] hover:bg-red-50 transition-all cursor-pointer"
                        title="Delete List"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {lists.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-gray-400 text-xs">
                    {t("contacts_lists.no_lists_yet", "No lists yet")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Folders Management Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/50">
          <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
            <Folder size={16} className="text-teal-600" />
            <span>{t("contacts_lists.folders", "Folders")}</span>
          </h2>
          <button 
            onClick={() => setShowFolderModal(true)}
            className="inline-flex items-center gap-1 text-[#2563EB] hover:text-[#1D4ED8] text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>{t("contacts_lists.add_folder", "Add Folder")}</span>
          </button>
        </div>

        <div className="p-5">
          {folders.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <FolderOpen size={24} className="mx-auto text-gray-300 mb-1.5" />
              <span className="text-xs">{t("contacts_lists.no_folders", "No folders created yet.")}</span>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50 -my-2.5">
              {folders.map(f => (
                <li key={f.id} className="flex items-center justify-between py-3 group">
                  <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                    {f.name}
                  </span>
                  <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => { setEditingFolder(f); setShowFolderModal(true); }} 
                      className="p-1 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors cursor-pointer"
                      title="Edit Folder"
                    >
                      <Edit size={14} />
                    </button>
                    <button 
                      onClick={() => handleDeleteFolder(f.id, f.name)} 
                      className="p-1 text-gray-400 hover:text-[#EF4444] hover:bg-red-50 rounded transition-colors cursor-pointer"
                      title="Delete Folder"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Modals */}
      {showFolderModal && (
        <FolderModal 
          editingFolder={editingFolder} 
          onClose={() => { setShowFolderModal(false); setEditingFolder(null); }} 
          onCreated={() => { 
            setShowFolderModal(false); 
            setEditingFolder(null); 
            showToast(editingFolder ? "Folder updated successfully" : "Folder created successfully"); 
            loadData(); 
          }} 
          onError={m => showToast(m, "error")} 
        />
      )}
      {showListModal && (
        <ListModal 
          folders={folders} 
          editingList={editingList} 
          onClose={() => { setShowListModal(false); setEditingList(null); }} 
          onCreated={() => { 
            setShowListModal(false); 
            setEditingList(null); 
            showToast(editingList ? "List updated successfully" : "List created successfully"); 
            loadData(); 
          }} 
          onError={m => showToast(m, "error")} 
        />
      )}

      {/* List Contacts Viewer Modal */}
      {viewingListContacts && (
        <Modal title={`${t("contacts_lists.list_members", "List Members:")} ${viewingListContacts.name}`} onClose={() => { setViewingListContacts(null); setListContacts([]); }}>
          <div className="max-h-[350px] overflow-y-auto pr-1">
            {loadingListContacts ? (
              <div className="py-12 text-center text-xs text-gray-400">
                <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2"></div>
                <span>{t("contacts_lists.loading_members", "Loading list contacts...")}</span>
              </div>
            ) : listContacts.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">
                <span>{t("contacts_lists.no_members", "No contacts are subscribed to this list.")}</span>
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider whitespace-nowrap">
                    <th className="py-2.5 px-3">{t("form.name", "Name")}</th>
                    <th className="py-2.5 px-3">{t("form.email", "Email")}</th>
                    <th className="py-2.5 px-3">{t("form.phone", "Phone")}</th>
                    <th className="py-2.5 px-3">{t("form.status", "Status")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-700 whitespace-nowrap">
                  {listContacts.map(c => {
                    const fullName = [c.first_name || c.attributes?.NOMBRE, c.last_name || c.attributes?.SURNAME].filter(Boolean).join(" ") || "Unnamed Contact"
                    const phone = c.phone || c.attributes?.LANDLINE_PHONE || "—"
                    return (
                      <tr key={c.id} className="hover:bg-gray-50/40">
                        <td className="py-2 px-3 font-semibold text-gray-800">{fullName}</td>
                        <td className="py-2 px-3">{c.email}</td>
                        <td className="py-2 px-3">{phone}</td>
                        <td className="py-2 px-3">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            c.status === "subscribed" 
                              ? "bg-green-50 text-green-700 border border-green-100" 
                              : "bg-red-50 text-red-700 border border-red-100"
                          }`}>
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
          <div className="pt-4 border-t border-gray-100 flex justify-end mt-4">
            <button 
              onClick={() => { setViewingListContacts(null); setListContacts([]); }} 
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer"
            >
              {t("actions.close", "Close")}
            </button>
          </div>
        </Modal>
      )}

      {filterAddList && (
        <FilterAddContactsModal
          list={filterAddList}
          onClose={() => setFilterAddList(null)}
          onDone={(added, skipped) => {
            setFilterAddList(null)
            showToast(`Added ${added} contact${added === 1 ? "" : "s"} to the list${skipped ? ` (${skipped} already members)` : ""}`)
            loadData()
          }}
          onError={m => showToast(m, "error")}
        />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function FolderModal({ editingFolder, onClose, onCreated, onError }) {
  const { t } = useLanguage()
  const [name, setName] = useState(editingFolder?.name || "")
  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      if (editingFolder) {
        await brevoContactsApi.updateFolder(editingFolder.id, { name })
      } else {
        await brevoContactsApi.createFolder({ name })
      }
      onCreated()
    } catch (e) { 
      onError(e.message) 
    } finally { 
      setSaving(false) 
    }
  }
  return (
    <Modal title={editingFolder ? t("actions.edit_folder", "Edit Folder") : t("actions.create_folder", "Create Folder")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("contacts_lists.folder_name_label", "Folder name *")}</label>
          <input 
            type="text"
            placeholder="e.g. Travel Promos"
            value={name} 
            onChange={e => setName(e.target.value)} 
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors"
            autoFocus 
            required
          />
        </div>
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
            className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? t("actions.saving", "Saving…") : (editingFolder ? t("actions.update", "Update") : t("actions.create", "Create"))}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const INQUIRY_TYPES = [
  "Newsletter Subscription",
  "Tour Package Inquiry",
  "Tailor-made Tours",
  "Architecture Workshops",
  "Architecture Talks",
  "Tour Bookings"
]

function ListModal({ folders, editingList, onClose, onCreated, onError }) {
  const { t } = useLanguage()
  const [name, setName] = useState(editingList?.name || "")
  const [description, setDescription] = useState(editingList?.description || "")
  const [folderId, setFolderId] = useState(editingList?.folder_id || "")
  const [selectedInquiries, setSelectedInquiries] = useState(editingList?.inquiry_types || [])
  const [saving, setSaving] = useState(false)

  const toggleInquiry = (t) => {
    setSelectedInquiries(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])
  }

  const toggleSelectAll = () => {
    if (selectedInquiries.length === INQUIRY_TYPES.length) {
      setSelectedInquiries([])
    } else {
      setSelectedInquiries([...INQUIRY_TYPES])
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const payload = {
        name,
        description: description || undefined,
        folder_id: folderId || undefined,
        inquiry_types: selectedInquiries
      }
      if (editingList) {
        await brevoContactsApi.updateList(editingList.id, payload)
      } else {
        await brevoContactsApi.createList(payload)
      }
      onCreated()
    } catch (e) { 
      onError(e.message) 
    } finally { 
      setSaving(false) 
    }
  }

  return (
    <Modal title={editingList ? t("actions.edit_list", "Edit List") : t("actions.create_list", "Create List")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("contacts_lists.list_name_label", "List name *")}</label>
          <input 
            type="text"
            placeholder="e.g. Autumn Departures"
            value={name} 
            onChange={e => setName(e.target.value)} 
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors"
            autoFocus 
            required 
          />
        </div>

        {/* Folder */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("contacts_lists.parent_folder", "Parent Folder")}</label>
          <select 
            value={folderId} 
            onChange={e => setFolderId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:border-[#2563EB] cursor-pointer"
          >
            <option value="">{t("contacts_lists.standalone", "No folder (Standalone)")}</option>
            {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.description", "Description")}</label>
          <input 
            type="text"
            placeholder="List purpose"
            value={description} 
            onChange={e => setDescription(e.target.value)} 
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors"
          />
        </div>

        {/* Inquiries Mapping */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5 flex items-center gap-1">
            <Info size={14} className="text-gray-400" />
            <span>{t("contacts_lists.map_inquiry_types", "Map to Inquiry Types")}</span>
          </label>
          <p className="text-xs text-gray-500 mb-2">
            {t("contacts_lists.map_inquiry_types_help", "New website inquiries of these types are added to this list automatically. When you save, existing inquiries of these types are added too.")}
          </p>
          <div className="flex flex-col gap-2 max-h-[140px] overflow-y-auto border border-gray-200 p-3 rounded-lg bg-gray-50/50">
            <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
              <input 
                type="checkbox" 
                checked={selectedInquiries.length === INQUIRY_TYPES.length} 
                onChange={toggleSelectAll} 
                className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
              />
              <span>{t("actions.select_all", "Select All")}</span>
            </label>
            <div className="border-t border-gray-200/80 my-1"></div>
            {INQUIRY_TYPES.map(tOption => (
              <label key={tOption} className="flex items-center gap-2 text-xs text-gray-600 font-semibold cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={selectedInquiries.includes(tOption)} 
                  onChange={() => toggleInquiry(tOption)} 
                  className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                />
                <span>{tOption}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Submit */}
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
            className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {saving ? t("actions.saving", "Saving…") : (editingList ? t("actions.update", "Update") : t("actions.create", "Create"))}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// Filter existing contacts (status / language / client type / newsletter /
// search) then bulk-add the selected ones to a list. The backend dedupes
// against existing memberships (uq_contact_list), so re-adding an already
// -member contact is a safe no-op reflected in the returned "skipped" count.
function FilterAddContactsModal({ list, onClose, onDone, onError }) {
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState("existing") // "existing" | "manual"
  const [filters, setFilters] = useState({ status: "", language: "", client_type: "", search: "" })
  const [results, setResults] = useState([])
  const [selected, setSelected] = useState(() => new Set())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [searched, setSearched] = useState(false)

  // Manual Contact Creation State
  const [manualForm, setManualForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    phone: "",
    language: "English"
  })

  const runSearch = async () => {
    setLoading(true)
    try {
      const params = { limit: 200 }
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v })
      const res = await brevoContactsApi.list(params)
      setResults(res.items || [])
      setSearched(true)
    } catch (e) {
      onError(e.message || "Failed to filter contacts")
    } finally {
      setLoading(false)
    }
  }

  // Automatically trigger search when filters change or activeTab shifts to existing
  useEffect(() => {
    if (activeTab === "existing") {
      runSearch()
    }
  }, [filters, activeTab])

  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }
  const toggleSelectAll = () => {
    setSelected(prev => prev.size === results.length ? new Set() : new Set(results.map(c => c.id)))
  }

  const submitExisting = async () => {
    if (selected.size === 0) return
    setSaving(true)
    try {
      const res = await brevoContactsApi.addMembersBulk(list.id, Array.from(selected))
      onDone(res.added, res.skipped)
    } catch (e) {
      onError(e.message || "Failed to add contacts to list")
    } finally {
      setSaving(false)
    }
  }

  const handleManualSubmit = async (e) => {
    e.preventDefault()
    if (!manualForm.email) return
    setSaving(true)
    try {
      const payload = {
        email: manualForm.email.trim(),
        first_name: manualForm.firstName.trim() || null,
        last_name: manualForm.lastName.trim() || null,
        phone: manualForm.phone.trim() || null,
        // No status: a contact added by staff starts unsubscribed until its
        // marketing consent is recorded (Edit contact -> Record consent).
        attributes: {
          idioma: manualForm.language
        },
        list_ids: [list.id]
      }
      await brevoContactsApi.create(payload)
      onDone(1, 0)
    } catch (e) {
      onError(e.message || "Failed to create contact")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`${t("contacts_lists.filter_add_title", "Add Contacts to:")} ${list.name}`} onClose={onClose}>
      <div className="space-y-4">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-150 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab("existing")}
            className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === "existing"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            {t("contacts_lists.select_existing", "Select Existing")}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              activeTab === "manual"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-gray-400 hover:text-gray-600"
            }`}
          >
            {t("contacts_lists.add_manually", "Create New Contact")}
          </button>
        </div>

        {activeTab === "manual" ? (
          <form onSubmit={handleManualSubmit} className="space-y-4 text-xs text-gray-600">
            <div className="flex flex-col gap-1">
              <label className="font-bold text-gray-700">{t("form.email", "Email")} *</label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={manualForm.email}
                onChange={e => setManualForm(prev => ({ ...prev, email: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#2563EB]"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="font-bold text-gray-700">{t("form.first_name", "First Name")}</label>
                <input
                  type="text"
                  placeholder="John"
                  value={manualForm.firstName}
                  onChange={e => setManualForm(prev => ({ ...prev, firstName: e.target.value }))}
                  className="px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-bold text-gray-700">{t("form.last_name", "Last Name")}</label>
                <input
                  type="text"
                  placeholder="Doe"
                  value={manualForm.lastName}
                  onChange={e => setManualForm(prev => ({ ...prev, lastName: e.target.value }))}
                  className="px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="font-bold text-gray-700">{t("form.phone", "Phone")}</label>
                <input
                  type="tel"
                  placeholder="+34 600 123 456"
                  value={manualForm.phone}
                  onChange={e => setManualForm(prev => ({ ...prev, phone: e.target.value }))}
                  className="px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-bold text-gray-700">{t("form.language", "Language")}</label>
                <select
                  value={manualForm.language}
                  onChange={e => setManualForm(prev => ({ ...prev, language: e.target.value }))}
                  className="px-3 py-2 border border-gray-200 rounded-lg outline-none bg-white focus:border-[#2563EB] cursor-pointer"
                >
                  <option value="English">English</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="Portuguese">Portuguese</option>
                  <option value="Catalan">Catalan</option>
                </select>
              </div>
            </div>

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
                disabled={saving || !manualForm.email}
                className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving ? t("actions.saving", "Creating…") : t("actions.create_add", "Create & Add")}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={filters.status}
                onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-white outline-none focus:border-[#2563EB] cursor-pointer w-full"
              >
                <option value="">{t("contacts_lists.any_status", "Any status")}</option>
                <option value="subscribed">Subscribed</option>
                <option value="unsubscribed">Unsubscribed</option>
              </select>
              
              <select
                value={filters.language}
                onChange={e => setFilters(f => ({ ...f, language: e.target.value }))}
                className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-white outline-none focus:border-[#2563EB] cursor-pointer w-full"
              >
                <option value="">{t("contacts_lists.any_language", "Any Language")}</option>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="Portuguese">Portuguese</option>
                <option value="Catalan">Catalan</option>
              </select>

              <select
                value={filters.client_type}
                onChange={e => setFilters(f => ({ ...f, client_type: e.target.value }))}
                className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs bg-white outline-none focus:border-[#2563EB] cursor-pointer w-full"
              >
                <option value="">{t("contacts_lists.any_client_type", "Any Client Type")}</option>
                <option value="Viajes">Viajes</option>
                <option value="Tours">Tours</option>
              </select>

              <input
                type="text"
                placeholder={t("contacts_lists.search_email_or_name", "Search by email or name…")}
                value={filters.search}
                onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
                className="col-span-2 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#2563EB] w-full"
              />
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-100">
                <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={results.length > 0 && selected.size === results.length}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                  />
                  <span>{t("actions.select_all", "Select All")}</span>
                </label>
                <span className="text-[11px] text-gray-400 font-semibold">{selected.size} {t("contacts_lists.selected", "selected")}</span>
              </div>
              <div className="max-h-[240px] overflow-y-auto">
                {loading ? (
                  <div className="py-8 text-center text-xs text-gray-400">
                    <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2"></div>
                    <span>{t("contacts_lists.loading_members", "Loading…")}</span>
                  </div>
                ) : results.length === 0 ? (
                  <div className="py-8 text-center text-xs text-gray-400">
                    {searched ? t("contacts_lists.no_matching_contacts", "No contacts match these filters.") : ""}
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {results.map(c => (
                      <li key={c.id} className="flex items-center gap-2.5 px-3 py-2 hover:bg-gray-50/60">
                        <input
                          type="checkbox"
                          checked={selected.has(c.id)}
                          onChange={() => toggle(c.id)}
                          className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-gray-800 truncate">
                            {[c.first_name, c.last_name].filter(Boolean).join(" ") || "Unnamed Contact"}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">{c.email}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
              >
                {t("actions.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={submitExisting}
                disabled={saving || selected.size === 0}
                className="px-4 py-2 bg-[#2563EB] text-white font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving ? t("actions.saving", "Adding…") : `${t("contacts_lists.add_selected", "Add selected to list")} (${selected.size})`}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
