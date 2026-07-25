import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X } from "lucide-react"
import { brevoSegmentsApi } from "../../lib/brevoApi"

const CATEGORY_LABELS = {
  email_marketing: "Email Marketing",
  sms_marketing: "SMS Marketing",
  demographics: "Demographics",
  sales: "Sales",
}
const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS)

const FIELD_OPTIONS = [
  { value: "status", label: "Status" },
  { value: "email", label: "Email" },
  { value: "created_at", label: "Signup date" },
]
const OPERATORS_BY_FIELD = {
  status: [{ value: "equals", label: "is" }],
  email: [{ value: "contains", label: "contains" }],
  created_at: [{ value: "within_days", label: "within (days)" }],
}

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  h2: { fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, color: "#111", margin: "0 0 12px" },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 8 },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 480, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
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

export default function BrevoSegmentsPage() {
  const [predefined, setPredefined] = useState([])
  const [custom, setCustom] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showModal, setShowModal] = useState(false)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [p, c] = await Promise.all([brevoSegmentsApi.predefined(), brevoSegmentsApi.list()])
      setPredefined(p); setCustom(c)
    } catch (e) {
      showToast(e.message || "Failed to load segments", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: "0 0 4px" }}>Segments</h1>
      <p style={{ fontFamily: "inherit", fontSize: "0.85rem", color: "#6B7280", margin: "0 0 20px" }}>
        Target the right contacts across Email Marketing, SMS Marketing, Demographics, and Sales.
      </p>

      <h2 style={s.h2}>Predefined Segments</h2>
      {loading ? <p style={{ fontFamily: "inherit", color: "#6B7280" }}>Loading…</p> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16, marginBottom: 28 }}>
          {predefined.map(seg => (
            <div key={seg.key} style={s.card}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#0EA5B7", textTransform: "uppercase" }}>{CATEGORY_LABELS[seg.category] || seg.category}</span>
                <span style={{ fontFamily: "inherit", fontSize: "1.2rem", fontWeight: 700, color: "#111" }}>{seg.contact_count}</span>
              </div>
              <h3 style={{ fontFamily: "inherit", fontSize: "0.92rem", fontWeight: 600, color: "#111", margin: 0 }}>{seg.name}</h3>
              <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: 0 }}>{seg.description}</p>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ ...s.h2, margin: 0 }}>Custom Segments</h2>
        <button style={s.btn} onClick={() => setShowModal(true)}><Plus size={14} /> New Segment</button>
      </div>
      {custom.length === 0 ? (
        <div style={s.panel}><p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#9CA3AF", margin: 0 }}>No custom segments yet.</p></div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
          {custom.map(seg => (
            <div key={seg.id} style={s.card}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#0EA5B7", textTransform: "uppercase" }}>{CATEGORY_LABELS[seg.category] || seg.category}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: "inherit", fontSize: "1.2rem", fontWeight: 700, color: "#111" }}>{seg.contact_count}</span>
                  <button onClick={async () => { try { await brevoSegmentsApi.remove(seg.id); showToast("Segment deleted"); load() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                </div>
              </div>
              <h3 style={{ fontFamily: "inherit", fontSize: "0.92rem", fontWeight: 600, color: "#111", margin: 0 }}>{seg.name}</h3>
              <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: 0 }}>
                Matches <strong>{seg.criteria?.match === "any" ? "any" : "all"}</strong> of {seg.criteria?.conditions?.length || 0} condition(s)
              </p>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <SegmentModal onClose={() => setShowModal(false)} onCreated={() => { setShowModal(false); showToast("Segment created"); load() }} onError={m => showToast(m, "error")} />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function SegmentModal({ onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [category, setCategory] = useState("email_marketing")
  const [match, setMatch] = useState("all")
  const [conditions, setConditions] = useState([{ field: "status", operator: "equals", value: "subscribed" }])
  const [saving, setSaving] = useState(false)

  const updateCondition = (idx, patch) => {
    setConditions(prev => prev.map((c, i) => {
      if (i !== idx) return c
      const next = { ...c, ...patch }
      if (patch.field) next.operator = OPERATORS_BY_FIELD[patch.field][0].value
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
      await brevoSegmentsApi.create({ name, category, criteria: { match, conditions } })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Custom Segment" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Segment name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />

        <label style={{ ...s.label, marginTop: 12 }}>Category</label>
        <select style={s.input} value={category} onChange={e => setCategory(e.target.value)}>
          {CATEGORY_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        <label style={{ ...s.label, marginTop: 12 }}>Match</label>
        <select style={s.input} value={match} onChange={e => setMatch(e.target.value)}>
          <option value="all">All conditions (AND)</option>
          <option value="any">Any condition (OR)</option>
        </select>

        <label style={{ ...s.label, marginTop: 12 }}>Conditions</label>
        {conditions.map((c, idx) => (
          <div key={idx} style={{ display: "flex", gap: 6, marginBottom: 6, alignItems: "center" }}>
            <select style={s.input} value={c.field} onChange={e => updateCondition(idx, { field: e.target.value })}>
              {FIELD_OPTIONS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <select style={{ ...s.input, maxWidth: 110 }} value={c.operator} onChange={e => updateCondition(idx, { operator: e.target.value })}>
              {OPERATORS_BY_FIELD[c.field].map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
            </select>
            {c.field === "status" ? (
              <select style={s.input} value={c.value} onChange={e => updateCondition(idx, { value: e.target.value })}>
                <option value="subscribed">Subscribed</option>
                <option value="unsubscribed">Unsubscribed</option>
              </select>
            ) : (
              <input style={s.input} value={c.value} onChange={e => updateCondition(idx, { value: e.target.value })} placeholder={c.field === "created_at" ? "30" : "value"} />
            )}
            <button type="button" onClick={() => removeCondition(idx)} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><X size={16} /></button>
          </div>
        ))}
        <button type="button" onClick={addCondition} style={{ ...s.btnGhost, marginBottom: 12 }}><Plus size={12} /> Add Condition</button>

        <button type="submit" disabled={saving} style={{ ...s.btn, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Segment"}</button>
      </form>
    </Modal>
  )
}
