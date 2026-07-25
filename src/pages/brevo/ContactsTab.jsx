import { useState, useEffect, useCallback } from "react"
import { brevoApi } from "../../lib/api"
import { s, Modal, fmtDate } from "./shared"

const emptyContact = { email: "", first_name: "", last_name: "", phone: "" }

export default function ContactsTab() {
  const [page, setPage] = useState({ items: [], total: 0, page: 1, page_size: 25 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [newContact, setNewContact] = useState(emptyContact)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  const [showAttributes, setShowAttributes] = useState(false)
  const [attributes, setAttributes] = useState([])
  const [newAttrName, setNewAttrName] = useState("")
  const [newAttrType, setNewAttrType] = useState("text")

  const load = useCallback(async (searchValue = search) => {
    setLoading(true)
    setError(null)
    try {
      const data = await brevoApi.contacts.list({ search: searchValue || undefined, page: 1, page_size: 25 })
      setPage(data)
    } catch (e) {
      setError(e.message || "Failed to load contacts")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const loadAttributes = async () => {
    try { setAttributes(await brevoApi.attributes.list()) } catch { /* ignore */ }
  }

  const handleCreateContact = async () => {
    if (!newContact.email.trim()) {
      setSaveError("Email is required.")
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      await brevoApi.contacts.create(newContact)
      setShowCreate(false)
      setNewContact(emptyContact)
      load()
    } catch (e) {
      setSaveError(e.message || "Failed to create contact")
    } finally {
      setSaving(false)
    }
  }

  const handleCreateAttribute = async () => {
    if (!newAttrName.trim()) return
    try {
      await brevoApi.attributes.create({ name: newAttrName.trim().toUpperCase(), type: newAttrType, category: "normal" })
      setNewAttrName("")
      loadAttributes()
    } catch (e) {
      alert(e.message || "Failed to create attribute")
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={s.sectionTitle}>Contacts {page.total ? `(${page.total})` : ""}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button style={s.btnSecondary} onClick={() => { setShowAttributes(true); loadAttributes() }}>Manage attributes</button>
          <button style={s.btnPrimary} onClick={() => setShowCreate(true)}>Create a contact</button>
        </div>
      </div>

      <div style={{ marginBottom: 14, maxWidth: 320 }}>
        <input
          style={s.input}
          placeholder="Search by name or email"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") load(search) }}
        />
      </div>

      {loading ? (
        <div style={{ color: "#6B7280" }}>Loading…</div>
      ) : error ? (
        <div style={{ color: "#B91C1C" }}>{error}</div>
      ) : (
        <div style={s.panel}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Contact</th>
                <th style={s.th}>Email</th>
                <th style={s.th}>Phone</th>
                <th style={s.th}>Subscribed</th>
                <th style={s.th}>Created</th>
              </tr>
            </thead>
            <tbody>
              {page.items.length === 0 ? (
                <tr><td style={s.td} colSpan={5}>No contacts yet.</td></tr>
              ) : page.items.map(c => (
                <tr key={c.id}>
                  <td style={s.td}>{[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"}</td>
                  <td style={s.td}>{c.email}</td>
                  <td style={s.td}>{c.phone || "—"}</td>
                  <td style={s.td}>{c.email_subscribed ? "Yes" : "No"}</td>
                  <td style={s.td}>{fmtDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <Modal title="Create a contact" onClose={() => setShowCreate(false)}>
          {saveError && <div style={{ color: "#B91C1C", fontSize: "0.82rem", marginBottom: 10 }}>{saveError}</div>}
          <div style={s.formRow}>
            <label style={s.label}>Email *</label>
            <input style={s.input} value={newContact.email} onChange={e => setNewContact({ ...newContact, email: e.target.value })} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>First name</label>
            <input style={s.input} value={newContact.first_name} onChange={e => setNewContact({ ...newContact, first_name: e.target.value })} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Last name</label>
            <input style={s.input} value={newContact.last_name} onChange={e => setNewContact({ ...newContact, last_name: e.target.value })} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Phone</label>
            <input style={s.input} value={newContact.phone} onChange={e => setNewContact({ ...newContact, phone: e.target.value })} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button style={s.btnSecondary} onClick={() => setShowCreate(false)}>Cancel</button>
            <button style={s.btnPrimary} onClick={handleCreateContact} disabled={saving}>{saving ? "Saving…" : "Create"}</button>
          </div>
        </Modal>
      )}

      {showAttributes && (
        <Modal title="Manage attributes" onClose={() => setShowAttributes(false)}>
          <div style={{ marginBottom: 16 }}>
            {attributes.length === 0 ? (
              <div style={{ color: "#6B7280", fontSize: "0.85rem" }}>No custom attributes yet.</div>
            ) : (
              <table style={s.table}>
                <thead><tr><th style={s.th}>Name</th><th style={s.th}>Type</th></tr></thead>
                <tbody>
                  {attributes.map(a => (
                    <tr key={a.id}><td style={s.td}>{a.name}</td><td style={s.td}>{a.type}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              <label style={s.label}>New attribute name</label>
              <input style={s.input} value={newAttrName} onChange={e => setNewAttrName(e.target.value)} />
            </div>
            <div>
              <label style={s.label}>Type</label>
              <select style={s.input} value={newAttrType} onChange={e => setNewAttrType(e.target.value)}>
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
                <option value="boolean">Boolean</option>
              </select>
            </div>
            <button style={s.btnPrimary} onClick={handleCreateAttribute}>Add</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
