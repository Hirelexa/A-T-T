import { useState, useEffect, useCallback } from "react"
import { brevoApi } from "../../lib/api"
import { s, Modal, fmtDate } from "./shared"

export default function ListsTab() {
  const [lists, setLists] = useState([])
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState("")
  const [folderId, setFolderId] = useState("")
  const [newFolderName, setNewFolderName] = useState("")
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [listsData, foldersData] = await Promise.all([brevoApi.lists.list(), brevoApi.folders.list()])
      setLists(listsData)
      setFolders(foldersData)
    } catch (e) {
      setError(e.message || "Failed to load lists")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async () => {
    if (!name.trim()) {
      setSaveError("List name is required.")
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      const payload = { name: name.trim() }
      if (folderId === "__new__") payload.folder_name = newFolderName.trim() || "New Folder"
      else if (folderId) payload.folder_id = folderId

      await brevoApi.lists.create(payload)
      setShowCreate(false)
      setName("")
      setFolderId("")
      setNewFolderName("")
      load()
    } catch (e) {
      setSaveError(e.message || "Failed to create list")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={s.sectionTitle}>Lists</h2>
        <button style={s.btnPrimary} onClick={() => setShowCreate(true)}>Create a list</button>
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
                <th style={s.th}>List</th>
                <th style={s.th}>Folder</th>
                <th style={s.th}>Contacts</th>
                <th style={s.th}>Created</th>
              </tr>
            </thead>
            <tbody>
              {lists.length === 0 ? (
                <tr><td style={s.td} colSpan={4}>No lists yet.</td></tr>
              ) : lists.map(l => (
                <tr key={l.id}>
                  <td style={s.td}>{l.name}</td>
                  <td style={s.td}>{l.folder_name || "—"}</td>
                  <td style={s.td}>{l.contacts_count}</td>
                  <td style={s.td}>{fmtDate(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <Modal title="Create a list" onClose={() => setShowCreate(false)}>
          {saveError && <div style={{ color: "#B91C1C", fontSize: "0.82rem", marginBottom: 10 }}>{saveError}</div>}
          <div style={s.formRow}>
            <label style={s.label}>List name *</label>
            <input style={s.input} value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Folder</label>
            <select style={s.input} value={folderId} onChange={e => setFolderId(e.target.value)}>
              <option value="">No folder</option>
              {folders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              <option value="__new__">+ Create new folder</option>
            </select>
          </div>
          {folderId === "__new__" && (
            <div style={s.formRow}>
              <label style={s.label}>New folder name</label>
              <input style={s.input} value={newFolderName} onChange={e => setNewFolderName(e.target.value)} />
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button style={s.btnSecondary} onClick={() => setShowCreate(false)}>Cancel</button>
            <button style={s.btnPrimary} onClick={handleCreate} disabled={saving}>{saving ? "Saving…" : "Create"}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
