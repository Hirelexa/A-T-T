export const s = {
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "18px 20px" },
  sectionTitle: { fontSize: "1.15rem", fontWeight: 700, color: "#111", margin: "0 0 16px" },
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: 20 },
  subTabs: { display: "flex", gap: 4, marginBottom: 18, borderBottom: "1px solid #E5E7EB" },
  subTabBtn: (active) => ({
    padding: "10px 16px", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600,
    color: active ? "#0EA5B7" : "#6B7280", background: "none", border: "none",
    borderBottom: active ? "2px solid #0EA5B7" : "2px solid transparent", cursor: "pointer",
  }),
  btnPrimary: {
    padding: "8px 16px", borderRadius: 6, background: "#0EA5B7", color: "#fff", border: "none",
    fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer",
  },
  btnSecondary: {
    padding: "8px 16px", borderRadius: 6, background: "#F3F4F6", color: "#111", border: "1px solid #E5E7EB",
    fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer",
  },
  input: {
    width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit",
    fontSize: "0.85rem", boxSizing: "border-box",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" },
  th: { padding: "8px 10px", textAlign: "left", color: "#6B7280", borderBottom: "1px solid #E5E7EB", fontWeight: 600 },
  td: { padding: "10px", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center",
    justifyContent: "center", zIndex: 100,
  },
  modal: { background: "#fff", borderRadius: 10, padding: 24, width: 440, maxWidth: "90vw", maxHeight: "85vh", overflowY: "auto" },
  formRow: { marginBottom: 14 },
  label: { display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 6 },
}

export function Modal({ title, onClose, children }) {
  return (
    <div style={s.modalOverlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "#6B7280" }}>×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function fmtDate(dStr) {
  if (!dStr) return "—"
  try { return new Date(dStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) }
  catch { return String(dStr) }
}
