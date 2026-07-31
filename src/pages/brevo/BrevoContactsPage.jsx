import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X, Edit, Eye } from "lucide-react"
import { brevoContactsApi } from "../../lib/brevoApi"
import { subscribeRealtime } from "../../lib/realtime"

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

export default function BrevoContactsPage() {
  const [lists, setLists] = useState([])
  const [contacts, setContacts] = useState([])
  const [contactsTotal, setContactsTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [listFilter, setListFilter] = useState("")
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  const [showContactModal, setShowContactModal] = useState(false)
  const [editingContact, setEditingContact] = useState(null)
  const [viewingContact, setViewingContact] = useState(null)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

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
      const res = await brevoContactsApi.list(params)
      setContacts(res.items); setContactsTotal(res.total)
    } catch (e) {
      showToast(e.message || "Failed to load contacts", "error")
    } finally {
      setLoading(false)
    }
  }, [page, listFilter])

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

  const totalPages = Math.max(1, Math.ceil(contactsTotal / PAGE_SIZE))

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Contacts</h1>
        <button style={s.btn} onClick={() => setShowContactModal(true)}><Plus size={14} /> New Contact</button>
      </div>

      <div style={s.panel}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
          <h2 style={s.h2}>Manage Contacts</h2>
          <select value={listFilter} onChange={e => { setListFilter(e.target.value); setPage(1) }} style={{ ...s.input, width: 220 }}>
            <option value="">All lists</option>
            {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", whiteSpace: "nowrap" }}>
            <thead>
              <tr>
                <th style={s.th}><input type="checkbox" style={{ cursor: "pointer" }} /> CONTACT</th>
                <th style={s.th}>SUBSCRIBED</th>
                <th style={s.th}>EMAIL</th>
                <th style={s.th}>CREATION DATE</th>
                <th style={s.th}>DESCRIPCION</th>
                <th style={s.th}>ALTA_EN_LA_BD</th>
                <th style={s.th}>TIPO_DE_CONTACTO</th>
                <th style={s.th}>BD_NEWSLETTER</th>
                <th style={s.th}>IDIOMA_OK</th>
                <th style={s.th}>IDIOMA</th>
                <th style={s.th}>LANDLINE_PHONE</th>
                <th style={s.th}>NOMBRE</th>
                <th style={s.th}>SURNAME</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td style={s.td} colSpan={14}>Loading…</td></tr>
              ) : contacts.length === 0 ? (
                <tr><td style={s.td} colSpan={14}>No contacts found.</td></tr>
              ) : contacts.map(c => {
                const emailVal = c.email || "—";
                const creationDateVal = c.created_at ? new Date(c.created_at).toLocaleDateString() : "—";
                const descripcionVal = c.attributes?.DESCRIPCION || c.attributes?.description || "—";
                const altaEnBdVal = c.attributes?.ALTA_EN_LA_BD || c.attributes?.alta_en_lista || "—";
                const tipoDeContactoVal = c.attributes?.TIPO_DE_CONTACTO || c.attributes?.tipo_de_cliente || "—";
                const bdNewsletterVal = c.attributes?.BD_NEWSLETTER || c.attributes?.bd_newsletter || "—";
                const idiomaOkVal = c.attributes?.IDIOMA_OK || "—";
                const idiomaVal = c.attributes?.IDIOMA || c.attributes?.idioma || c.language || "—";
                const landlinePhoneVal = c.attributes?.LANDLINE_PHONE || c.phone || "—";
                const nombreVal = c.first_name || c.attributes?.NOMBRE || "—";
                const surnameVal = c.last_name || c.attributes?.SURNAME || "—";

                return (
                  <tr key={c.id}>
                    <td style={s.td}><input type="checkbox" style={{ cursor: "pointer" }} /></td>
                    <td style={s.td}>
                      {c.status === "subscribed" ? (
                        <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 600, background: "#DCFCE7", color: "#166534" }}>Email</span>
                      ) : (
                        <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 600, background: "#FEE2E2", color: "#991B1B" }}>Unsubscribed</span>
                      )}
                    </td>
                    <td style={{ ...s.td, fontWeight: 600, color: "#111827" }}>{emailVal}</td>
                    <td style={s.td}>{creationDateVal}</td>
                    <td style={s.td}>{descripcionVal}</td>
                    <td style={s.td}>{altaEnBdVal}</td>
                    <td style={s.td}>{tipoDeContactoVal}</td>
                    <td style={s.td}>{bdNewsletterVal}</td>
                    <td style={s.td}>{idiomaOkVal}</td>
                    <td style={s.td}>{idiomaVal}</td>
                    <td style={s.td}>{landlinePhoneVal}</td>
                    <td style={s.td}>{nombreVal}</td>
                    <td style={s.td}>{surnameVal}</td>
                    <td style={s.td}>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={() => setViewingContact(c)} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Eye size={14} /></button>
                        <button onClick={() => { setEditingContact(c); setShowContactModal(true) }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Edit size={14} /></button>
                        <button onClick={async () => { try { await brevoContactsApi.remove(c.id); showToast("Contact deleted"); loadContacts(); } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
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

      {showContactModal && (
        <ContactModal lists={lists} editingContact={editingContact} onClose={() => { setShowContactModal(false); setEditingContact(null) }} onCreated={() => { setShowContactModal(false); setEditingContact(null); showToast(editingContact ? "Contact updated" : "Contact created"); loadContacts() }} onError={m => showToast(m, "error")} />
      )}
      {viewingContact && (
        <ContactViewModal contact={viewingContact} lists={lists} onClose={() => setViewingContact(null)} />
      )}

      <Toast toast={toast} />
    </div>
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
            <label style={{ ...s.label, fontSize: "0.7rem", color: "#6B7280" }}>City</label>
            <input style={s.input} placeholder="City" value={attrValues.city || ""} onChange={e => setAttrValues(prev => ({ ...prev, city: e.target.value }))} />
          </div>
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
          <div>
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
            <span style={{ color: "#6B7280" }}>DESCRIPCION:</span>
            <span style={{ color: "#111827", wordBreak: "break-word" }}>{contact.attributes?.DESCRIPCION || contact.attributes?.description || "—"}</span>

            <span style={{ color: "#6B7280" }}>ALTA_EN_LA_BD:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.ALTA_EN_LA_BD || contact.attributes?.alta_en_lista || "—"}</span>
            
            <span style={{ color: "#6B7280" }}>TIPO_DE_CONTACTO:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.TIPO_DE_CONTACTO || contact.attributes?.tipo_de_cliente || "—"}</span>
            
            <span style={{ color: "#6B7280" }}>BD_NEWSLETTER:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.BD_NEWSLETTER || contact.attributes?.bd_newsletter || "—"}</span>

            <span style={{ color: "#6B7280" }}>IDIOMA_OK:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.IDIOMA_OK || "—"}</span>
            
            <span style={{ color: "#6B7280" }}>IDIOMA:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.IDIOMA || contact.attributes?.idioma || contact.language || "—"}</span>

            <span style={{ color: "#6B7280" }}>LANDLINE_PHONE:</span>
            <span style={{ color: "#111827" }}>{contact.attributes?.LANDLINE_PHONE || contact.phone || "—"}</span>

            <span style={{ color: "#6B7280" }}>NOMBRE:</span>
            <span style={{ color: "#111827" }}>{contact.first_name || contact.attributes?.NOMBRE || "—"}</span>

            <span style={{ color: "#6B7280" }}>SURNAME:</span>
            <span style={{ color: "#111827" }}>{contact.last_name || contact.attributes?.SURNAME || "—"}</span>
          </div>
        </div>
        <button onClick={onClose} style={{ ...s.btn, marginTop: 12, background: "#6B7280", justifyContent: "center" }}>Close</button>
      </div>
    </Modal>
  )
}
