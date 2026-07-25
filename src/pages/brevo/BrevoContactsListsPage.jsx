import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X } from "lucide-react"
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
  const [showAttrModal, setShowAttrModal] = useState(false)
  const [showListModal, setShowListModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const loadStatic = useCallback(async () => {
    try {
      const [f, a, l] = await Promise.all([
        brevoContactsApi.listFolders(),
        brevoContactsApi.listAttributes(),
        brevoContactsApi.listLists(),
      ])
      setFolders(f); setAttributes(a); setLists(l)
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

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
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
                  <button onClick={async () => { try { await brevoContactsApi.deleteFolder(f.id); showToast("Folder deleted"); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div style={s.panel}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <h2 style={s.h2}>Attributes</h2>
            <button style={s.btnGhost} onClick={() => setShowAttrModal(true)}><Plus size={12} /> New Attribute</button>
          </div>
          {attributes.length === 0 ? <p style={{ fontFamily: "inherit", fontSize: "0.8rem", color: "#9CA3AF" }}>No custom attributes yet.</p> : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
              {attributes.map(a => (
                <li key={a.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151" }}>
                  <span>{a.name} <span style={{ color: "#9CA3AF" }}>({a.type})</span></span>
                  <button onClick={async () => { try { await brevoContactsApi.deleteAttribute(a.id); showToast("Attribute deleted"); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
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
                <td style={s.td}>{l.name}</td>
                <td style={s.td}>{folders.find(f => f.id === l.folder_id)?.name || "—"}</td>
                <td style={s.td}>{l.contact_count}</td>
                <td style={s.td}>
                  <button onClick={async () => { try { await brevoContactsApi.deleteList(l.id); showToast("List deleted"); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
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
                    <button onClick={async () => { try { await brevoContactsApi.remove(c.id); showToast("Contact deleted"); loadContacts(); loadStatic() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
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
        <FolderModal onClose={() => setShowFolderModal(false)} onCreated={() => { setShowFolderModal(false); showToast("Folder created"); loadStatic() }} onError={m => showToast(m, "error")} />
      )}
      {showAttrModal && (
        <AttributeModal onClose={() => setShowAttrModal(false)} onCreated={() => { setShowAttrModal(false); showToast("Attribute created"); loadStatic() }} onError={m => showToast(m, "error")} />
      )}
      {showListModal && (
        <ListModal folders={folders} onClose={() => setShowListModal(false)} onCreated={() => { setShowListModal(false); showToast("List created"); loadStatic() }} onError={m => showToast(m, "error")} />
      )}
      {showContactModal && (
        <ContactModal lists={lists} attributes={attributes} onClose={() => setShowContactModal(false)} onCreated={() => { setShowContactModal(false); showToast("Contact created"); loadContacts(); loadStatic() }} onError={m => showToast(m, "error")} />
      )}

      <Toast toast={toast} />
    </div>
  )
}

function FolderModal({ onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try { await brevoContactsApi.createFolder({ name }); onCreated() } catch (e) { onError(e.message) } finally { setSaving(false) }
  }
  return (
    <Modal title="New Folder" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Folder name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Folder"}</button>
      </form>
    </Modal>
  )
}

function AttributeModal({ onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [type, setType] = useState("text")
  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try { await brevoContactsApi.createAttribute({ name, type }); onCreated() } catch (e) { onError(e.message) } finally { setSaving(false) }
  }
  return (
    <Modal title="New Attribute" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Attribute name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus />
        <label style={{ ...s.label, marginTop: 12 }}>Type</label>
        <select style={s.input} value={type} onChange={e => setType(e.target.value)}>
          <option value="text">Text</option>
          <option value="number">Number</option>
          <option value="date">Date</option>
          <option value="boolean">Boolean</option>
          <option value="category">Category</option>
        </select>
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Attribute"}</button>
      </form>
    </Modal>
  )
}

function ListModal({ folders, onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [folderId, setFolderId] = useState("")
  const [saving, setSaving] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      await brevoContactsApi.createList({ name, description: description || undefined, folder_id: folderId || undefined })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }
  return (
    <Modal title="New List" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>List name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus />
        <label style={{ ...s.label, marginTop: 12 }}>Folder</label>
        <select style={s.input} value={folderId} onChange={e => setFolderId(e.target.value)}>
          <option value="">No folder</option>
          {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <label style={{ ...s.label, marginTop: 12 }}>Description</label>
        <input style={s.input} value={description} onChange={e => setDescription(e.target.value)} />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create List"}</button>
      </form>
    </Modal>
  )
}

function ContactModal({ lists, attributes, onClose, onCreated, onError }) {
  const [email, setEmail] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [listIds, setListIds] = useState([])
  const [attrValues, setAttrValues] = useState({})
  const [saving, setSaving] = useState(false)

  const toggleList = (id) => setListIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setSaving(true)
    try {
      await brevoContactsApi.create({
        email, first_name: firstName || undefined, last_name: lastName || undefined, phone: phone || undefined,
        list_ids: listIds, attributes: attrValues,
      })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Contact" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Email</label>
        <input type="email" style={s.input} value={email} onChange={e => setEmail(e.target.value)} autoFocus required />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
          <div><label style={s.label}>First name</label><input style={s.input} value={firstName} onChange={e => setFirstName(e.target.value)} /></div>
          <div><label style={s.label}>Last name</label><input style={s.input} value={lastName} onChange={e => setLastName(e.target.value)} /></div>
        </div>
        <label style={{ ...s.label, marginTop: 12 }}>Phone</label>
        <input style={s.input} value={phone} onChange={e => setPhone(e.target.value)} />

        {attributes.length > 0 && (
          <>
            <label style={{ ...s.label, marginTop: 12 }}>Custom attributes</label>
            {attributes.map(a => (
              <input
                key={a.id} placeholder={a.name} style={{ ...s.input, marginBottom: 6 }}
                value={attrValues[a.name] || ""}
                onChange={e => setAttrValues(prev => ({ ...prev, [a.name]: e.target.value }))}
              />
            ))}
          </>
        )}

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

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Contact"}</button>
      </form>
    </Modal>
  )
}
