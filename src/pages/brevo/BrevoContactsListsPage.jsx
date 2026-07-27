import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X, Edit, Eye } from "lucide-react"
import { brevoContactsApi } from "../../lib/brevoApi"

const PAGE_SIZE = 10

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  h2: { fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, color: "#111", margin: "0 0 12px" },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 420, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

function Modal({ title, onClose, children }) {
  return (
    <div style={s.modalOverlay} onClick={onClose}>
      <div style={s.modalCard} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? "#FEE2E2" : "#DCFCE7", color: toast.type === "error" ? "#991B1B" : "#166534", padding: "10px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, zIndex: 200 }}>
      {toast.message}
    </div>
  )
}

export default function BrevoContactsListsPage() {
  const [folders, setFolders] = useState([])
  const [attributes, setAttributes] = useState([])
  const [lists, setLists] = useState([])
  const [contacts, setContacts] = useState([])
  const [contactsTotal, setContactsTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [listFilter, setListFilter] = useState("")
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [showFolderModal, setShowFolderModal] = useState(false)
  const [showListModal, setShowListModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)
  const [editingFolder, setEditingFolder] = useState(null)
  const [editingList, setEditingList] = useState(null)
  const [editingContact, setEditingContact] = useState(null)
  const [viewingContact, setViewingContact] = useState(null)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const loadStatic = useCallback(async () => {
    try {
      const [f, l] = await Promise.all([
        brevoContactsApi.listFolders(),
        brevoContactsApi.listLists(),
      ])
      setFolders(f); setLists(l)
    } catch (e) {
      showToast(e.message || "Failed to load", "error")
    }
  }, [])

  const loadContacts = useCallback(async () => {
    setLoading(true)
    try {
      const skip = (page - 1) * PAGE_SIZE
      const params = { skip, limit: PAGE_SIZE }
      if (listFilter) params.list_id = listFilter
      const res = await brevoContactsApi.list(params)
      setContacts(res.items); setContactsTotal(res.total)
    } catch (e) {
      showToast(e.message || "Failed to load contacts", "error")
    } finally {
      setLoading(false)
    }
  }, [page, listFilter])

  useEffect(() => { loadStatic() }, [loadStatic])
  useEffect(() => { loadContacts() }, [loadContacts])

  const totalPages = Math.max(1, Math.ceil(contactsTotal / PAGE_SIZE))

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Contacts & Lists</h1>
        <button style={s.btn} onClick={() => setShowContactModal(true)}><Plus size={14} /> New Contact</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16, marginBottom: 16 }}>
        <div style={s.panel}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h2 style={s.h2}>Folders</h2>
            <button style={s.btnGhost} onClick={() => setShowFolderModal(true)}><Plus size={12} /> New Folder</button>
          </div>
          {folders.length === 0 ? <p style={{ fontFamily: "inherit", fontSize: "0.8rem", color: "#9CA3AF" }}>No folders yet.</p> : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
              {folders.map(f => (
                <li key={f.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151" }}>
                  <span>{f.name}</span>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => { setEditingFolder(f); setShowFolderModal(true) }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Edit size={14} /></button>
                    <button onClick={async () => { try { await brevoContactsApi.deleteFolder(f.id); showToast("Folder deleted"); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div style={{ ...s.panel, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <h2 style={s.h2}>Lists</h2>
          <button style={s.btnGhost} onClick={() => setShowListModal(true)}><Plus size={12} /> New List</button>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={s.th}>Name</th><th style={s.th}>Folder</th><th style={s.th}>Contacts</th><th style={s.th}></th></tr></thead>
          <tbody>
            {lists.map(l => (
              <tr key={l.id}>
                <td style={{ ...s.td, cursor: "pointer", color: "#0EA5B7", fontWeight: 600 }} onClick={() => { setListFilter(l.id); setPage(1) }}>{l.name}</td>
                <td style={s.td}>{folders.find(f => f.id === l.folder_id)?.name || "—"}</td>
                <td style={s.td}>{l.contact_count}</td>
                <td style={s.td}>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => { setEditingList(l); setShowListModal(true) }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Edit size={14} /></button>
                    <button onClick={async () => { try { await brevoContactsApi.deleteList(l.id); showToast("List deleted"); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {lists.length === 0 && <tr><td style={s.td} colSpan={4}>No lists yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <div style={s.panel}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <h2 style={s.h2}>Contacts</h2>
          <select value={listFilter} onChange={e => { setListFilter(e.target.value); setPage(1) }} style={{ ...s.input, width: 220 }}>
            <option value="">All lists</option>
            {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", whiteSpace: "nowrap" }}>
            <thead>
              <tr>
                <th style={s.th}><input type="checkbox" style={{ cursor: "pointer" }} /></th>
                <th style={s.th}>Contact</th>
                <th style={s.th}>Subscribed</th>
                <th style={s.th}>Email</th>
                <th style={s.th}>Creation Date</th>
                <th style={s.th}>Description</th>
                <th style={s.th}>Alta en Lista</th>
                <th style={s.th}>Tipo de Cliente</th>
                <th style={s.th}>BD Newsletter</th>
                <th style={s.th}>Idioma</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td style={s.td} colSpan={11}>Loading…</td></tr>
              ) : contacts.length === 0 ? (
                <tr><td style={s.td} colSpan={11}>No contacts found.</td></tr>
              ) : contacts.map(c => (
                <tr key={c.id}>
                  <td style={s.td}><input type="checkbox" style={{ cursor: "pointer" }} /></td>
                  <td style={{ ...s.td, fontWeight: 600, color: "#111827" }}>{[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"}</td>
                  <td style={s.td}>
                    {c.status === "subscribed" ? (
                      <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 600, background: "#DCFCE7", color: "#166534" }}>Email</span>
                    ) : (
                      <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 600, background: "#FEE2E2", color: "#991B1B" }}>Unsubscribed</span>
                    )}
                  </td>
                  <td style={s.td}>{c.email}</td>
                  <td style={s.td}>{c.created_at ? new Date(c.created_at).toLocaleDateString() : "—"}</td>
                  <td style={s.td}>{c.attributes?.description || "Inquiry request submitted from web portal."}</td>
                  <td style={s.td}>{c.attributes?.alta_en_lista || (c.status === "subscribed" ? "Quiero recibir e..." : "No quiero recib...")}</td>
                  <td style={s.td}>{c.attributes?.tipo_de_cliente || "Tours"}</td>
                  <td style={s.td}>{c.attributes?.bd_newsletter || "General Updates"}</td>
                  <td style={s.td}>{c.attributes?.idioma || c.language || "English"}</td>
                  <td style={s.td}>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={() => setViewingContact(c)} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Eye size={14} /></button>
                      <button onClick={() => { setEditingContact(c); setShowContactModal(true) }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Edit size={14} /></button>
                      <button onClick={async () => { try { await brevoContactsApi.remove(c.id); showToast("Contact deleted"); loadContacts(); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12 }}>
          <span style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280" }}>
            {contactsTotal === 0 ? "0 contacts" : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, contactsTotal)} of ${contactsTotal}`}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <button style={s.btnGhost} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#4B5563", padding: "6px 4px" }}>{page} / {totalPages}</span>
            <button style={s.btnGhost} disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {showFolderModal && (
        <FolderModal editingFolder={editingFolder} onClose={() => { setShowFolderModal(false); setEditingFolder(null) }} onCreated={() => { setShowFolderModal(false); setEditingFolder(null); showToast(editingFolder ? "Folder updated" : "Folder created"); loadStatic() }} onError={m => showToast(m, "error")} />
      )}
      {showListModal && (
        <ListModal folders={folders} editingList={editingList} onClose={() => { setShowListModal(false); setEditingList(null) }} onCreated={() => { setShowListModal(false); setEditingList(null); showToast(editingList ? "List updated" : "List created"); loadStatic() }} onError={m => showToast(m, "error")} />
      )}
      {showContactModal && (
        <ContactModal lists={lists} editingContact={editingContact} onClose={() => { setShowContactModal(false); setEditingContact(null) }} onCreated={() => { setShowContactModal(false); setEditingContact(null); showToast(editingContact ? "Contact updated" : "Contact created"); loadContacts(); loadStatic() }} onError={m => showToast(m, "error")} />
      )}
      {viewingContact && (
        <ContactViewModal contact={viewingContact} lists={lists} onClose={() => setViewingContact(null)} />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function FolderModal({ editingFolder, onClose, onCreated, onError }) {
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
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }
  return (
    <Modal title={editingFolder ? "Edit Folder" : "New Folder"} onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Folder name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : (editingFolder ? "Update Folder" : "Create Folder")}</button>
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
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={editingList ? "Edit List" : "New List"} onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>List name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />
        <label style={{ ...s.label, marginTop: 12 }}>Folder</label>
        <select style={s.input} value={folderId} onChange={e => setFolderId(e.target.value)}>
          <option value="">No folder</option>
          {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <label style={{ ...s.label, marginTop: 12 }}>Description</label>
        <input style={s.input} value={description} onChange={e => setDescription(e.target.value)} />

        <label style={{ ...s.label, marginTop: 12, fontWeight: 600 }}>Map to Inquiry Types</label>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 150, overflowY: "auto", border: "1px solid #E5E7EB", padding: 10, borderRadius: 6, background: "#F9FAFB", marginBottom: 12 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", fontWeight: 600, color: "#111827", cursor: "pointer" }}>
            <input type="checkbox" checked={selectedInquiries.length === INQUIRY_TYPES.length} onChange={toggleSelectAll} />
            Select All
          </label>
          <div style={{ borderTop: "1px solid #E5E7EB", margin: "4px 0" }}></div>
          {INQUIRY_TYPES.map(t => (
            <label key={t} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#374151", cursor: "pointer" }}>
              <input type="checkbox" checked={selectedInquiries.includes(t)} onChange={() => toggleInquiry(t)} />
              {t}
            </label>
          ))}
        </div>

        <button type="submit" disabled={saving} style={{ ...s.btn, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : (editingList ? "Update List" : "Create List")}</button>
      </form>
    </Modal>
  )
}

function ContactModal({ editingContact, lists, onClose, onCreated, onError }) {
  const [email, setEmail] = useState(editingContact?.email || "")
  const [firstName, setFirstName] = useState(editingContact?.first_name || "")
  const [lastName, setLastName] = useState(editingContact?.last_name || "")
  const [phone, setPhone] = useState(editingContact?.phone || "")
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
        email, first_name: firstName || undefined, last_name: lastName || undefined, phone: phone || undefined,
        list_ids: listIds, attributes: attrValues,
      }
      if (editingContact) {
        await brevoContactsApi.update(editingContact.id, payload)
      } else {
        await brevoContactsApi.create(payload)
      }
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={editingContact ? "Edit Contact" : "New Contact"} onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Email</label>
        <input type="email" style={s.input} value={email} onChange={e => setEmail(e.target.value)} autoFocus required />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
          <div><label style={s.label}>First name</label><input style={s.input} value={firstName} onChange={e => setFirstName(e.target.value)} /></div>
          <div><label style={s.label}>Last name</label><input style={s.input} value={lastName} onChange={e => setLastName(e.target.value)} /></div>
        </div>
        <label style={{ ...s.label, marginTop: 12 }}>Phone</label>
        <input style={s.input} value={phone} onChange={e => setPhone(e.target.value)} />

        <label style={{ ...s.label, marginTop: 12, fontWeight: 600 }}>Custom attributes</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
          <div>
            <label style={{ ...s.label, fontSize: "0.7rem", color: "#6B7280" }}>Description</label>
            <input style={s.input} placeholder="Description" value={attrValues.description || ""} onChange={e => setAttrValues(prev => ({ ...prev, description: e.target.value }))} />
          </div>
          <div>
            <label style={{ ...s.label, fontSize: "0.7rem", color: "#6B7280" }}>Alta en Lista</label>
            <input style={s.input} placeholder="Alta en Lista" value={attrValues.alta_en_lista || ""} onChange={e => setAttrValues(prev => ({ ...prev, alta_en_lista: e.target.value }))} />
          </div>
          <div>
            <label style={{ ...s.label, fontSize: "0.7rem", color: "#6B7280" }}>Tipo de Cliente</label>
            <input style={s.input} placeholder="Tipo de Cliente" value={attrValues.tipo_de_cliente || ""} onChange={e => setAttrValues(prev => ({ ...prev, tipo_de_cliente: e.target.value }))} />
          </div>
          <div>
            <label style={{ ...s.label, fontSize: "0.7rem", color: "#6B7280" }}>BD Newsletter</label>
            <input style={s.input} placeholder="BD Newsletter" value={attrValues.bd_newsletter || ""} onChange={e => setAttrValues(prev => ({ ...prev, bd_newsletter: e.target.value }))} />
          </div>
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ ...s.label, fontSize: "0.7rem", color: "#6B7280" }}>Idioma</label>
            <input style={s.input} placeholder="Idioma" value={attrValues.idioma || ""} onChange={e => setAttrValues(prev => ({ ...prev, idioma: e.target.value }))} />
          </div>
        </div>

        {lists.length > 0 && (
          <>
            <label style={{ ...s.label, marginTop: 12 }}>Lists</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {lists.map(l => (
                <label key={l.id} style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#374151" }}>
                  <input type="checkbox" checked={listIds.includes(l.id)} onChange={() => toggleList(l.id)} />
                  {l.name}
                </label>
              ))}
            </div>
          </>
        )}

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : (editingContact ? "Update Contact" : "Create Contact")}</button>
      </form>
    </Modal>
  )
}

function ContactViewModal({ contact, lists, onClose }) {
  const contactLists = lists.filter(l => contact.list_ids?.includes(l.id))
  return (
    <Modal title="Contact Details" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <label style={{ ...s.label, marginBottom: 2 }}>Full Name</label>
          <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#111827" }}>
            {[contact.first_name, contact.last_name].filter(Boolean).join(" ") || "—"}
          </div>
        </div>
        <div>
          <label style={{ ...s.label, marginBottom: 2 }}>Email</label>
          <div style={{ fontSize: "0.9rem", color: "#374151" }}>{contact.email}</div>
        </div>
        <div>
          <label style={{ ...s.label, marginBottom: 2 }}>Phone</label>
          <div style={{ fontSize: "0.9rem", color: "#374151" }}>{contact.phone || "-"}</div>
        </div>
        <div>
          <label style={{ ...s.label, marginBottom: 2 }}>Subscription Status</label>
          <div style={{ display: "inline-block", padding: "2px 8px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, background: contact.status === "subscribed" ? "#DEF7EC" : "#FDE8E8", color: contact.status === "subscribed" ? "#03543F" : "#9B1C1C" }}>
            {contact.status}
          </div>
        </div>
        <div>
          <label style={{ ...s.label, marginBottom: 2 }}>Creation Date</label>
          <div style={{ fontSize: "0.85rem", color: "#4B5563" }}>{contact.created_at ? new Date(contact.created_at).toLocaleDateString() : "—"}</div>
        </div>
        <div>
          <label style={{ ...s.label, marginBottom: 2 }}>Assigned Lists</label>
          {contactLists.length === 0 ? <div style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>No lists assigned</div> : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {contactLists.map(l => (
                <span key={l.id} style={{ background: "#F3F4F6", color: "#374151", padding: "3px 8px", borderRadius: 6, fontSize: "0.76rem", fontWeight: 500 }}>{l.name}</span>
              ))}
            </div>
          )}
        </div>
        <div style={{ borderTop: "1px solid #F3F4F6", marginTop: 8, paddingTop: 12 }}>
          <h4 style={{ margin: "0 0 8px", fontSize: "0.8rem", fontWeight: 600, color: "#4B5563" }}>Custom Attributes</h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "8px 12px", fontSize: "0.82rem" }}>
            <span style={{ color: "#6B7280" }}>Description:</span>
            <span style={{ color: "#111827", wordBreak: "break-word" }}>{contact.attributes?.description || "Inquiry request submitted from web portal."}</span>
            
            <span style={{ color: "#6B7280" }}>Alta en Lista:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.alta_en_lista || (contact.status === "subscribed" ? "Quiero recibir e..." : "No quiero recib...")}</span>
            
            <span style={{ color: "#6B7280" }}>Tipo de Cliente:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.tipo_de_cliente || "Tours"}</span>
            
            <span style={{ color: "#6B7280" }}>BD Newsletter:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.bd_newsletter || "General Updates"}</span>
            
            <span style={{ color: "#6B7280" }}>Idioma:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.idioma || contact.language || "English"}</span>
          </div>
        </div>
        <button onClick={onClose} style={{ ...s.btn, marginTop: 12, background: "#6B7280", justifyContent: "center" }}>Close</button>
      </div>
    </Modal>
  )
}
