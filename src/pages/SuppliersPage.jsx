import { useState, useEffect, useCallback, Fragment } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { X, ChevronUp, ChevronDown } from "lucide-react"
import { useLanguage } from "../i18n"
import { suppliersApi, isAdmin } from "../lib/api"

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff",
  green: "#22C55E", red: "#EF4444",
}

const th = { padding: "14px 20px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.78rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "16px 20px", fontFamily: "inherit" }
const emptyTd = { padding: "48px 20px", textAlign: "center", color: C.subtle, fontFamily: "inherit" }

const overlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }
const modalBox = { background: "#fff", width: 520, borderRadius: 12, padding: 32, position: "relative", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", maxHeight: "90vh", overflowY: "auto" }
const closeBtn = { position: "absolute", top: 24, right: 24, background: "transparent", border: "none", color: C.subtle, cursor: "pointer", lineHeight: 1, display: "flex", padding: 0 }
const modalTitle = { fontSize: "1.25rem", fontWeight: 600, color: C.dark, marginBottom: 24, fontFamily: "inherit" }
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const cancelBtn = { height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: `1px solid ${C.primary}`, cursor: "pointer" }
const submitBtn = (disabled) => ({ height: 42, padding: "0 24px", borderRadius: 6, background: disabled ? "#9CA3AF" : C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })

const SUPPLIER_TYPES = ["hotel", "transport", "activity", "restaurant", "other"]

export default function SuppliersPage() {
  const { t } = useLanguage()
  const admin = isAdmin()

  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(false)

  const [expandedId, setExpandedId] = useState(null)
  const [services, setServices] = useState({})
  const [servicesLoading, setServicesLoading] = useState(false)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState({ name: "", type: "hotel", contact_email: "", contact_phone: "", country: "" })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState("")

  const [serviceModalFor, setServiceModalFor] = useState(null) // supplier id
  const [serviceForm, setServiceForm] = useState({ name: "", description: "", unit_price: "", currency: "USD" })
  const [addingService, setAddingService] = useState(false)
  const [serviceError, setServiceError] = useState("")

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchSuppliers = useCallback(() => {
    setLoading(true)
    suppliersApi.list(0, 200)
      .then(data => setSuppliers(data || []))
      .catch(() => setSuppliers([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchSuppliers() }, [fetchSuppliers])

  const loadServices = useCallback((supplierId) => {
    setServicesLoading(true)
    suppliersApi.listServices(supplierId)
      .then(data => setServices(prev => ({ ...prev, [supplierId]: data || [] })))
      .catch(() => setServices(prev => ({ ...prev, [supplierId]: [] })))
      .finally(() => setServicesLoading(false))
  }, [])

  const toggleExpand = (supplierId) => {
    if (expandedId === supplierId) { setExpandedId(null); return }
    setExpandedId(supplierId)
    if (!services[supplierId]) loadServices(supplierId)
  }

  const openCreateModal = () => {
    setCreateForm({ name: "", type: "hotel", contact_email: "", contact_phone: "", country: "" })
    setCreateError("")
    setShowCreateModal(true)
  }

  const handleCreate = () => {
    if (!createForm.name.trim()) { setCreateError("Please enter a supplier name."); return }
    if (!createForm.type.trim()) { setCreateError("Please select a type."); return }
    setCreateError("")
    setCreating(true)
    suppliersApi.create({
      name: createForm.name.trim(),
      type: createForm.type.trim(),
      contact_email: createForm.contact_email.trim() || undefined,
      contact_phone: createForm.contact_phone.trim() || undefined,
      country: createForm.country.trim() || undefined,
    })
      .then(() => {
        setShowCreateModal(false)
        showToast("Supplier created successfully!")
        fetchSuppliers()
      })
      .catch(err => setCreateError(err.message || "Failed to create supplier."))
      .finally(() => setCreating(false))
  }

  const openServiceModal = (supplierId) => {
    setServiceForm({ name: "", description: "", unit_price: "", currency: "USD" })
    setServiceError("")
    setServiceModalFor(supplierId)
  }

  const handleAddService = () => {
    if (!serviceForm.name.trim()) { setServiceError("Please enter a service name."); return }
    const price = Number(serviceForm.unit_price)
    if (!serviceForm.unit_price || Number.isNaN(price)) { setServiceError("Please enter a valid unit price."); return }
    setServiceError("")
    setAddingService(true)
    suppliersApi.addService(serviceModalFor, {
      name: serviceForm.name.trim(),
      description: serviceForm.description.trim() || undefined,
      unit_price: price,
      currency: serviceForm.currency.trim() || "USD",
    })
      .then(() => {
        showToast("Service added successfully!")
        const supplierId = serviceModalFor
        setServiceModalFor(null)
        loadServices(supplierId)
      })
      .catch(err => setServiceError(err.message || "Failed to add service."))
      .finally(() => setAddingService(false))
  }

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg, padding: 40 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
            <div>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{t("suppliers.title", "Suppliers")}</h1>
              <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0 }}>{t("suppliers.subtitle", "Manage suppliers and the services they offer.")}</p>
            </div>
            {admin && (
              <button
                onClick={openCreateModal}
                style={{ height: 42, padding: "0 20px", borderRadius: 6, background: C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
              >
                {t("suppliers.new_supplier", "+ New Supplier")}
              </button>
            )}
          </div>

          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 900, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    <th style={th}>Name</th>
                    <th style={th}>Type</th>
                    <th style={th}>Contact Email</th>
                    <th style={th}>Contact Phone</th>
                    <th style={th}>Country</th>
                    <th style={th}></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={emptyTd}>Loading suppliers…</td></tr>
                  ) : suppliers.length === 0 ? (
                    <tr><td colSpan={6} style={emptyTd}>No suppliers found.</td></tr>
                  ) : suppliers.map(sup => (
                    <Fragment key={sup.id}>
                      <tr onClick={() => toggleExpand(sup.id)} style={{ borderBottom: `1px solid ${C.border}`, cursor: "pointer" }}>
                        <td style={{ ...td, fontWeight: 600 }}>{sup.name}</td>
                        <td style={{ ...td, textTransform: "capitalize" }}>{sup.type}</td>
                        <td style={td}>{sup.contact_email || "—"}</td>
                        <td style={td}>{sup.contact_phone || "—"}</td>
                        <td style={td}>{sup.country || "—"}</td>
                        <td style={{ ...td, textAlign: "right", color: C.primary }}>{expandedId === sup.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</td>
                      </tr>
                      {expandedId === sup.id && (
                        <tr>
                          <td colSpan={6} style={{ padding: 0, background: "#FAFBFC", borderBottom: `1px solid ${C.border}` }}>
                            <div style={{ padding: "20px 32px" }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                                <h4 style={{ margin: 0, fontSize: "0.85rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>Services</h4>
                                {admin && (
                                  <button
                                    onClick={() => openServiceModal(sup.id)}
                                    style={{ height: 32, padding: "0 14px", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                                  >
                                    + Add Service
                                  </button>
                                )}
                              </div>
                              {servicesLoading && !services[sup.id] ? (
                                <div style={{ color: C.subtle, fontSize: "0.85rem", fontFamily: "inherit" }}>Loading services…</div>
                              ) : (services[sup.id] || []).length === 0 ? (
                                <div style={{ color: C.subtle, fontSize: "0.85rem", fontFamily: "inherit" }}>No services yet.</div>
                              ) : (
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                                  <thead>
                                    <tr>
                                      <th style={th}>Name</th>
                                      <th style={th}>Description</th>
                                      <th style={th}>Unit Price</th>
                                      <th style={th}>Currency</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(services[sup.id] || []).map(svc => (
                                      <tr key={svc.id} style={{ borderTop: `1px solid ${C.border}` }}>
                                        <td style={td}>{svc.name}</td>
                                        <td style={td}>{svc.description || "—"}</td>
                                        <td style={td}>{Number(svc.unit_price).toFixed(2)}</td>
                                        <td style={td}>{svc.currency}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Create Supplier Modal */}
        {showCreateModal && (
          <div style={overlay} onClick={e => e.target === e.currentTarget && !creating && setShowCreateModal(false)}>
            <div style={modalBox}>
              <button onClick={() => setShowCreateModal(false)} style={closeBtn} aria-label="Close"><X size={22} /></button>
              <h2 style={modalTitle}>New Supplier</h2>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Name <span style={{ color: C.red }}>*</span></label>
                <input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} style={input} placeholder="e.g. Grand Hotel Barcelona" />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Type <span style={{ color: C.red }}>*</span></label>
                <select
                  value={createForm.type}
                  onChange={e => setCreateForm(f => ({ ...f, type: e.target.value }))}
                  style={{ ...input, cursor: "pointer" }}
                >
                  {SUPPLIER_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Contact Email</label>
                <input type="email" value={createForm.contact_email} onChange={e => setCreateForm(f => ({ ...f, contact_email: e.target.value }))} style={input} placeholder="contact@supplier.com" />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Contact Phone</label>
                <input value={createForm.contact_phone} onChange={e => setCreateForm(f => ({ ...f, contact_phone: e.target.value }))} style={input} placeholder="+1 555 000 0000" />
              </div>

              <div style={{ marginBottom: 8 }}>
                <label style={label}>Country</label>
                <input value={createForm.country} onChange={e => setCreateForm(f => ({ ...f, country: e.target.value }))} style={input} placeholder="e.g. Spain" />
              </div>

              {createError && <p style={{ color: C.red, fontSize: "0.83rem", marginTop: 12, marginBottom: 0, fontFamily: "inherit" }}>{createError}</p>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 24 }}>
                <button onClick={() => setShowCreateModal(false)} style={cancelBtn}>Cancel</button>
                <button onClick={handleCreate} disabled={creating} style={submitBtn(creating)}>{creating ? "Creating…" : "Create Supplier"}</button>
              </div>
            </div>
          </div>
        )}

        {/* Add Service Modal */}
        {serviceModalFor && (
          <div style={overlay} onClick={e => e.target === e.currentTarget && !addingService && setServiceModalFor(null)}>
            <div style={modalBox}>
              <button onClick={() => setServiceModalFor(null)} style={closeBtn} aria-label="Close"><X size={22} /></button>
              <h2 style={modalTitle}>Add Service</h2>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Name <span style={{ color: C.red }}>*</span></label>
                <input value={serviceForm.name} onChange={e => setServiceForm(f => ({ ...f, name: e.target.value }))} style={input} placeholder="e.g. Airport transfer" />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Description</label>
                <input value={serviceForm.description} onChange={e => setServiceForm(f => ({ ...f, description: e.target.value }))} style={input} placeholder="Optional description" />
              </div>

              <div style={{ display: "flex", gap: 16, marginBottom: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={label}>Unit Price <span style={{ color: C.red }}>*</span></label>
                  <input type="number" min="0" step="0.01" value={serviceForm.unit_price} onChange={e => setServiceForm(f => ({ ...f, unit_price: e.target.value }))} style={input} placeholder="0.00" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={label}>Currency</label>
                  <input value={serviceForm.currency} onChange={e => setServiceForm(f => ({ ...f, currency: e.target.value.toUpperCase() }))} style={input} placeholder="USD" maxLength={3} />
                </div>
              </div>

              {serviceError && <p style={{ color: C.red, fontSize: "0.83rem", marginTop: 12, marginBottom: 0, fontFamily: "inherit" }}>{serviceError}</p>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 24 }}>
                <button onClick={() => setServiceModalFor(null)} style={cancelBtn}>Cancel</button>
                <button onClick={handleAddService} disabled={addingService} style={submitBtn(addingService)}>{addingService ? "Adding…" : "Add Service"}</button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: toast.type === "error" ? C.red : C.green, color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
            {toast.message}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
