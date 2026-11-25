import { ChevronUp, ChevronDown, Trash2, Plus } from "lucide-react"

/**
 * Editable cancellation table (platform tests 25/11 #2.15): rows of
 * { period, charge } — e.g. "More than 90 days" / "15%" — that can be added,
 * removed and reordered, plus a free note under the table (air tickets…).
 * Used by Site settings → Booking defaults and the trip wizard.
 */
export default function CancellationTermsEditor({ terms = [], note = "", onChange, disabled = false, idPrefix = "cancel" }) {
  const rows = Array.isArray(terms) ? terms : []
  const emit = (nextRows, nextNote = note) => onChange?.({ cancellationTerms: nextRows, cancellationNote: nextNote })
  const setRow = (i, patch) => emit(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  const move = (from, to) => {
    if (to < 0 || to >= rows.length) return
    const next = [...rows]
    const [m] = next.splice(from, 1)
    next.splice(to, 0, m)
    emit(next)
  }
  const input = { height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid #E5E7EB", fontFamily: "inherit", fontSize: "0.78rem", color: "#111", outline: "none", boxSizing: "border-box", background: disabled ? "#F9FAFB" : "#fff" }
  const iconBtn = (off) => ({ border: "1px solid #E5E7EB", background: off ? "#F9FAFB" : "#fff", color: off ? "#D1D5DB" : "#4B5563", cursor: off ? "not-allowed" : "pointer", borderRadius: 4, width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 })

  return (
    <div data-testid={`${idPrefix}-editor`}>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 140px 92px", gap: 8, fontSize: "0.68rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
        <span>Cancellation (days before departure)</span>
        <span>Charge</span>
        <span />
      </div>
      {rows.length === 0 && (
        <p style={{ margin: "0 0 8px", fontSize: "0.75rem", color: "#9CA3AF" }}>No rows — add the first one below.</p>
      )}
      {rows.map((row, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 140px 92px", gap: 8, marginBottom: 6, alignItems: "center" }}>
          <input
            aria-label={`Cancellation period ${i + 1}`}
            value={row.period || ""}
            disabled={disabled}
            onChange={(e) => setRow(i, { period: e.target.value })}
            placeholder="e.g. More than 90 days"
            style={{ ...input, width: "100%" }}
          />
          <input
            aria-label={`Cancellation charge ${i + 1}`}
            value={row.charge || ""}
            disabled={disabled}
            onChange={(e) => setRow(i, { charge: e.target.value })}
            placeholder="e.g. 15%"
            style={{ ...input, width: "100%" }}
          />
          <div style={{ display: "flex", gap: 4 }}>
            <button type="button" aria-label={`Move row ${i + 1} up`} title="Move up" disabled={disabled || i === 0} onClick={() => move(i, i - 1)} style={iconBtn(disabled || i === 0)}><ChevronUp size={13} /></button>
            <button type="button" aria-label={`Move row ${i + 1} down`} title="Move down" disabled={disabled || i === rows.length - 1} onClick={() => move(i, i + 1)} style={iconBtn(disabled || i === rows.length - 1)}><ChevronDown size={13} /></button>
            <button type="button" aria-label={`Remove row ${i + 1}`} title="Remove row" disabled={disabled} onClick={() => emit(rows.filter((_, idx) => idx !== i))} style={{ ...iconBtn(disabled), color: disabled ? "#D1D5DB" : "#EF4444" }}><Trash2 size={13} /></button>
          </div>
        </div>
      ))}
      {!disabled && (
        <button
          type="button"
          onClick={() => emit([...rows, { period: "", charge: "" }])}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 4, background: "none", border: "none", padding: 0, cursor: "pointer", color: "#2563EB", fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600 }}
        >
          <Plus size={14} /> Add row
        </button>
      )}
      <label htmlFor={`${idPrefix}-note`} style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, color: "#6B7280", margin: "12px 0 6px" }}>
        Note under the table
      </label>
      <textarea
        id={`${idPrefix}-note`}
        value={note || ""}
        disabled={disabled}
        onChange={(e) => emit(rows, e.target.value)}
        rows={2}
        style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #E5E7EB", fontFamily: "inherit", fontSize: "0.76rem", resize: "vertical", boxSizing: "border-box", background: disabled ? "#F9FAFB" : "#fff" }}
      />
    </div>
  )
}
