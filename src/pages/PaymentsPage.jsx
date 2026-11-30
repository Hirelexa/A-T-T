import { useState, useRef, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { PaymentLinksTab } from "../components/PaymentLinksTab"
import { PaymentMethodsTab } from "../components/PaymentMethodsTab"
import { AnimatePresence } from "framer-motion"
import { paymentsApi, bookingsApi, isAdmin } from "../lib/api"
import { useLanguage } from "../i18n"
import { subscribeRealtime } from "../lib/realtime"
import { X, CheckCircle } from "lucide-react"

// Client feedback 26/11: Payments is the ACTIONS page — request, record and refund
// payments, payment links and (Master only) payment-method settings. The complete
// transaction history lives in one table at Reports → Transactions.

const TRANSACTIONS_ROUTE = "/reports/transactions"
const RECENT_LIMIT = 10

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#2563EB" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
  primaryBtn: { height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" },
  outlineBtn: { height: 40, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#1F2937", cursor: "pointer" },
  label: { display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 6 },
  input: { width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#111827", fontFamily: "inherit", boxSizing: "border-box", background: "#fff" },
  overlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(17,24,39,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 20 },
  modal: { background: "#fff", width: 560, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.15)", border: "1px solid #E5E7EB" },
  modalHeader: { padding: "20px 24px", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "#fff", zIndex: 1 },
}

// Methods a refund can be sent through from here (Stripe or PayPal). Everything
// else (bank transfer, Open Banking, cash…) is refunded outside the platform.
const STRIPE_METHODS = new Set(["card", "stripe", "stripe_checkout"])
const PAYPAL_METHODS = new Set(["paypal"])
const refundChannel = (method) => {
  const m = String(method || "").toLowerCase()
  if (STRIPE_METHODS.has(m)) return "stripe"
  if (PAYPAL_METHODS.has(m)) return "paypal"
  return null
}

const RECORD_METHODS = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "card_terminal", label: "Card (in person / terminal)" },
  { value: "paypal", label: "PayPal (received outside the website)" },
  { value: "other", label: "Other" },
]

const formatMoney = (amount, currency) => {
  const cur = String(currency || "EUR").toUpperCase()
  const value = Number(amount || 0)
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: cur }).format(value)
  } catch {
    return `${value.toFixed(2)} ${cur}`
  }
}

const formatDateStr = (dateInput) => {
  if (!dateInput) return ""
  try {
    const d = new Date(dateInput)
    if (isNaN(d.getTime())) return String(dateInput).slice(0, 10)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, "0")
    const dd = String(d.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
  } catch {
    return String(dateInput).slice(0, 10)
  }
}

const formatDateTimeStr = (dateInput) => {
  if (!dateInput) return "—"
  const d = new Date(dateInput)
  if (isNaN(d.getTime())) return String(dateInput)
  return `${formatDateStr(d)}, ${d.toLocaleTimeString()}`
}

// "es" -> "Spanish", "fr" -> "French". Uses the browser's own language names, so any
// language code a booking site sends works without keeping a hardcoded list here.
const languageName = (code) => {
  if (!code) return ""
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(String(code)) || ""
  } catch {
    return ""
  }
}

// "Spanish Booked Trip" / "English Booked Tour". The language is the one stored on the
// booking (sent by the site it was made from). Bookings that pre-date language tracking
// simply read "Booked Trip" — a language is never guessed.
const bookedLabel = (kind, languageOrCode) => {
  const noun = kind === "tour" ? "Tour" : "Trip"
  const value = String(languageOrCode || "").trim()
  // A language code ("es", "pt-br") is looked up; anything longer is already a name ("English").
  const isCode = /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(value)
  const lang = isCode ? languageName(value) : value
  return lang ? `${lang} Booked ${noun}` : `Booked ${noun}`
}

const STATUS_STYLE = {
  completed: { background: "#DEF7EC", color: "#03543F" },
  partial: { background: "#DEF7EC", color: "#03543F" },
  pending: { background: "#FEF3C7", color: "#92400E" },
  failed: { background: "#FEE2E2", color: "#991B1B" },
  cancelled: { background: "#F3F4F6", color: "#4B5563" },
  refunded: { background: "#EDE9FE", color: "#5B21B6" },
  partially_refunded: { background: "#EDE9FE", color: "#5B21B6" },
}

function StatusBadge({ status }) {
  const key = String(status || "").toLowerCase()
  const style = STATUS_STYLE[key] || { background: "#F3F4F6", color: "#374151" }
  return (
    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: "0.72rem", fontWeight: 600, whiteSpace: "nowrap", ...style }}>
      {key ? key.replace(/_/g, " ") : "—"}
    </span>
  )
}

function Dropdown({ isOpen, onClose, children, style }) {
  const ref = useRef()
  useEffect(() => {
    const handleClick = (e) => {
      if (isOpen && ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [isOpen, onClose])

  if (!isOpen) return null
  return (
    <div ref={ref} onClick={e => e.stopPropagation()} style={{ position: "absolute", top: "100%", left: 0, marginTop: 8, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 50, ...style }}>
      {children}
    </div>
  )
}

const bookingOptionLabel = (b) => {
  const ref = `#${String(b.id || "").slice(0, 8).toUpperCase()}`
  const who = b.customer?.full_name || b.customer?.email || ""
  const total = formatMoney(b.total_price, "EUR")
  const due = Number(b.balance_due || 0) > 0 ? ` · due ${formatMoney(b.balance_due, "EUR")}` : ""
  return [ref, who].filter(Boolean).join(" — ") + ` — total ${total}${due}`
}

export default function PaymentsPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const master = isAdmin()

  const categories = [
    { id: "overview",        label: t("payments.tab_overview", "Overview") },
    { id: "payment-links",   label: t("payments.tab_payment_links", "Payment Links") },
    ...(master ? [{ id: "payment-methods", label: t("payments.tab_payment_methods", "Payment methods") }] : []),
  ]

  const [activeCategory, setActiveCategory] = useState("overview")
  const [payments, setPayments] = useState([])
  const [paymentsLoading, setPaymentsLoading] = useState(true)
  const [paymentsError, setPaymentsError] = useState("")
  const [paymentsById, setPaymentsById] = useState({})

  // The last RECENT_LIMIT rows of the real ledger (GET /payments, newest first).
  const fetchPayments = async () => {
    try {
      const data = await paymentsApi.list(0, RECENT_LIMIT)
      const raw = Array.isArray(data) ? data : []
      setPayments(raw.map(p => {
        const kind = p.booking_kind === "tour" ? "tour" : "trip"
        return {
          id: p.id,
          type: kind,
          typeLabel: p.booking_id ? bookedLabel(kind, p.booking_language) : (p.payment_link_id ? "Payment link" : "Payment"),
          amount: p.amount,
          currency: p.currency || "EUR",
          method: p.method || "",
          status: p.status || "",
          customerName: p.customer_name || "",
          customerEmail: p.customer_email || "",
          trip: p.trip_title || "",
          tripRef: p.booking_id ? String(p.booking_id).slice(0, 8).toUpperCase() : "",
          departure: p.departure_date ? formatDateStr(p.departure_date) : "",
          date: formatDateStr(p.paid_at || p.created_at),
        }
      }))
      setPaymentsById(Object.fromEntries(raw.filter(p => p.id).map(p => [p.id, p])))
      setPaymentsError("")
    } catch (err) {
      setPayments([])
      setPaymentsError(err?.message || t("payments.load_error", "Payments could not be loaded."))
    } finally {
      setPaymentsLoading(false)
    }
  }

  useEffect(() => {
    fetchPayments()
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "payment.completed" || event_type === "invoice.created") {
        fetchPayments()
      }
    })
    return unsubscribe
  }, [])

  // Modals state
  const [activeModal, setActiveModal] = useState(null) // 'record' | 'request' | 'payment_details' | 'refund' | null

  // Dropdowns
  const [activeDropdown, setActiveDropdown] = useState(null)
  const toggleDropdown = (id, e) => {
    e.stopPropagation()
    setActiveDropdown(activeDropdown === id ? null : id)
  }

  // Toast
  const [toast, setToast] = useState(null)
  const showToast = (message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }

  // Bookings for the Record / Request selectors (loaded when a modal opens).
  const [bookingsList, setBookingsList] = useState([])
  const loadBookings = () => {
    bookingsApi.list(0, 200)
      .then(data => { if (Array.isArray(data)) setBookingsList(data) })
      .catch(() => {})
  }

  // ── Record payment (POST /payments/manual) ──
  const emptyRecord = { bookingId: "", amount: "", currency: "EUR", method: "bank_transfer", reference: "", customerName: "", customerEmail: "" }
  const [recordForm, setRecordForm] = useState(emptyRecord)
  const [recordSubmitting, setRecordSubmitting] = useState(false)
  const [recordError, setRecordError] = useState("")

  const openRecordModal = () => {
    setRecordForm(emptyRecord)
    setRecordError("")
    setActiveModal("record")
    loadBookings()
  }

  const handleRecordPayment = (e) => {
    e.preventDefault()
    setRecordError("")
    const amount = Number(recordForm.amount)
    if (!amount || amount <= 0) {
      setRecordError(t("payments.record_amount_required", "Enter the amount received (greater than 0)."))
      return
    }
    if (!recordForm.bookingId && !recordForm.customerName.trim() && !recordForm.customerEmail.trim()) {
      setRecordError(t("payments.record_who_required", "Choose a booking, or enter the customer's name or email."))
      return
    }
    setRecordSubmitting(true)
    paymentsApi.createManual({
      booking_id: recordForm.bookingId || undefined,
      amount,
      currency: recordForm.currency,
      method: recordForm.method,
      status: "completed",
      provider_ref: recordForm.reference.trim() || undefined,
      customer_name: recordForm.customerName.trim() || undefined,
      customer_email: recordForm.customerEmail.trim() || undefined,
    })
      .then(() => {
        showToast(t("payments.record_success", "Payment recorded"))
        setActiveModal(null)
        fetchPayments()
      })
      .catch(err => setRecordError(err?.message || t("payments.record_error", "The payment could not be recorded.")))
      .finally(() => setRecordSubmitting(false))
  }

  // ── Request payment (Stripe intent / PayPal order) ──
  const [requestBookingId, setRequestBookingId] = useState("")
  const [requestAmount, setRequestAmount] = useState("")
  const [requestCurrency, setRequestCurrency] = useState("EUR")
  const [requestSubmitting, setRequestSubmitting] = useState(false)
  const [requestResult, setRequestResult] = useState(null) // { type: 'stripe'|'paypal', ... }

  // Discount code check (validation only — it does not change the amount charged).
  const [discountCode, setDiscountCode] = useState("")
  const [discountResult, setDiscountResult] = useState(null)
  const [discountChecking, setDiscountChecking] = useState(false)

  const handleValidateDiscount = () => {
    if (!discountCode.trim()) return
    setDiscountChecking(true)
    setDiscountResult(null)
    paymentsApi.validateDiscount(discountCode.trim())
      .then(data => setDiscountResult({ valid: true, ...data }))
      .catch(err => setDiscountResult({ valid: false, message: err.message || "Invalid discount code" }))
      .finally(() => setDiscountChecking(false))
  }

  const openRequestModal = () => {
    setRequestBookingId("")
    setRequestAmount("")
    setRequestCurrency("EUR")
    setRequestResult(null)
    setDiscountCode("")
    setDiscountResult(null)
    setActiveModal("request")
    loadBookings()
  }

  const handleStripeCharge = () => {
    if (!requestBookingId || !requestAmount) {
      showToast(t("payments.request_required", "Booking and amount are required"), "error")
      return
    }
    setRequestSubmitting(true)
    paymentsApi.stripeCreateIntent({ booking_id: requestBookingId, amount: Number(requestAmount), currency: requestCurrency.toLowerCase() })
      .then(data => {
        setRequestResult({ type: "stripe", ...data })
        showToast(t("payments.toast_stripe_intent_created", "Stripe payment intent created successfully"))
        fetchPayments()
      })
      .catch(err => showToast(err.message || "Failed to create Stripe payment intent", "error"))
      .finally(() => setRequestSubmitting(false))
  }

  const handlePaypalOrder = () => {
    if (!requestBookingId || !requestAmount) {
      showToast(t("payments.request_required", "Booking and amount are required"), "error")
      return
    }
    setRequestSubmitting(true)
    paymentsApi.paypalCreateOrder({ booking_id: requestBookingId, amount: Number(requestAmount), currency: requestCurrency })
      .then(data => {
        setRequestResult({ type: "paypal", ...data })
        showToast(t("payments.toast_paypal_order_created", "PayPal order created successfully"))
        fetchPayments()
      })
      .catch(err => showToast(err.message || "Failed to create PayPal order", "error"))
      .finally(() => setRequestSubmitting(false))
  }

  const handlePaypalCapture = () => {
    if (!requestResult?.order_id) return
    setRequestSubmitting(true)
    paymentsApi.paypalCapture({ order_id: requestResult.order_id })
      .then(data => {
        setRequestResult(prev => ({ ...prev, ...data, captured: true }))
        showToast(t("payments.toast_paypal_order_captured", "PayPal order captured"))
        fetchPayments()
      })
      .catch(err => showToast(err.message || "Failed to capture PayPal order", "error"))
      .finally(() => setRequestSubmitting(false))
  }

  // ── Payment details ──
  const [selectedPaymentId, setSelectedPaymentId] = useState(null)
  const [paymentDetail, setPaymentDetail] = useState(null)
  const [paymentDetailLoading, setPaymentDetailLoading] = useState(false)
  const [paymentDetailError, setPaymentDetailError] = useState("")
  const openPaymentDetails = (payment) => {
    if (!payment.id) { showToast("No payment ID available for this row", "error"); return }
    setSelectedPaymentId(payment.id)
    setPaymentDetail(null)
    setPaymentDetailError("")
    setActiveModal("payment_details")
    setPaymentDetailLoading(true)
    // Full booking/customer/participant/payment history for this payment, from the backend.
    paymentsApi.details(payment.id)
      .then(data => setPaymentDetail(data))
      .catch(err => setPaymentDetailError(err.message || "Could not load payment details"))
      .finally(() => setPaymentDetailLoading(false))
  }

  // ── Refunds (Stripe / PayPal) ──
  const [refundPaymentId, setRefundPaymentId] = useState(null)
  const [refundMethod, setRefundMethod] = useState(null)
  const [refundCurrency, setRefundCurrency] = useState("EUR")
  const [refundAmount, setRefundAmount] = useState("")
  const [refundReason, setRefundReason] = useState("")
  const [refundSubmitting, setRefundSubmitting] = useState(false)
  const [refundResult, setRefundResult] = useState(null)

  const openRefundModal = (payment) => {
    const refundable = Math.max(0, Number(payment.amount || 0) - Number(payment.refunded_amount || 0))
    setRefundPaymentId(payment.id)
    setRefundMethod(payment.method || payment.payment_method || null)
    setRefundCurrency(payment.currency || "EUR")
    setRefundAmount(refundable ? String(Math.round(refundable * 100) / 100) : "")
    setRefundReason("")
    setRefundResult(null)
    setActiveDropdown(null)
    setActiveModal("refund")
  }

  const handleProcessRefund = () => {
    if (!refundPaymentId || !refundAmount) {
      showToast("Amount is required", "error")
      return
    }
    const channel = refundChannel(refundMethod)
    if (!channel) return
    setRefundSubmitting(true)
    const refundCall = channel === "stripe" ? paymentsApi.refund : paymentsApi.paypalRefund
    refundCall({ payment_id: refundPaymentId, amount: Number(refundAmount), reason: refundReason || undefined })
      .then(data => {
        setRefundResult(data)
        showToast(t("payments.toast_refund_processed", "Refund processed"))
        fetchPayments()
      })
      .catch(err => showToast(err.message || "Failed to process refund", "error"))
      .finally(() => setRefundSubmitting(false))
  }

  const th = { padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", whiteSpace: "nowrap" }
  const td = { padding: "14px 16px", color: "#6B7280" }

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {categories.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                  {cat.label}
                  {active && <span style={{ color: "#6B7280" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          onClick={() => navigate(TRANSACTIONS_ROUTE)}
          style={{ ...s.sidebarBtn(false), marginTop: 16, color: "#2563EB", fontWeight: 600, borderTop: "1px solid #F3F4F6", borderRadius: 0, paddingTop: 16 }}
        >
          {t("payments.view_all_transactions", "View all transactions")}
          <span>→</span>
        </button>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", background: "#F9FAFB", overflowY: "auto" }}>
        {activeCategory === "overview" ? (
          <>
            {/* Header + actions */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
              <div>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#111827", margin: "0 0 6px 0" }}>{t("payments.title", "Payments")}</h1>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280", maxWidth: 560 }}>
                  {t("payments.actions_intro", "Record payments you receive, request card or PayPal payments, and refund them. The complete history of every transaction is in Reports → Transactions.")}
                </p>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <button onClick={openRecordModal} style={s.primaryBtn}>{t("payments.record_payment", "Record payment")}</button>
                <button onClick={openRequestModal} style={s.outlineBtn}>{t("payments.request_payment", "Request payment")}</button>
              </div>
            </div>

            {/* View all transactions — prominent link to the unified Reports table */}
            <button
              type="button"
              onClick={() => navigate(TRANSACTIONS_ROUTE)}
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "18px 22px", marginBottom: 32, borderRadius: 12, border: "1px solid #BFDBFE", background: "#EFF6FF", cursor: "pointer", fontFamily: "inherit", textAlign: "left" }}
            >
              <span>
                <span style={{ display: "block", fontSize: "1rem", fontWeight: 700, color: "#1D4ED8" }}>{t("payments.view_all_transactions", "View all transactions")}</span>
                <span style={{ display: "block", fontSize: "0.8rem", color: "#3B82F6", marginTop: 2 }}>
                  {t("payments.view_all_transactions_help", "Customer, product, quantity, payment method, due date and payment date for every payment, in one table.")}
                </span>
              </span>
              <span style={{ fontSize: "1.4rem", color: "#1D4ED8" }}>→</span>
            </button>

            {/* Recent payments */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 12, flexWrap: "wrap" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.15rem", fontWeight: 700, color: "#4B5563", margin: 0 }}>{t("payments.recent_payments", "Recent Payments")}</h2>
              <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{t("payments.recent_payments_hint", "Latest 10 payments")}</span>
            </div>

            {/* overflowX:auto so a narrow screen scrolls sideways instead of clipping columns. */}
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto", marginBottom: 32 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={th}>{t("payments.type", "Type")}</th>
                    <th style={th}>{t("payments.amount", "Amount")}</th>
                    <th style={th}>{t("payments.payment_status", "Status")}</th>
                    <th style={th}>{t("payments.method", "Method")}</th>
                    <th style={th}>{t("payments.customer", "Customer")}</th>
                    <th style={th}>{t("payments.trip", "Trip / Booking")}</th>
                    <th style={th}>{t("payments.date", "Date")}</th>
                    <th style={{ padding: "14px 16px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {paymentsLoading ? (
                    <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: "#6B7280" }}>{t("payments.loading_payments", "Loading payments...")}</td></tr>
                  ) : paymentsError ? (
                    <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: "#B91C1C" }}>{paymentsError}</td></tr>
                  ) : payments.length === 0 ? (
                    <tr><td colSpan={8} style={{ padding: "40px 24px", textAlign: "center", color: "#6B7280" }}>{t("payments.no_payments_yet", "No payments yet.")}</td></tr>
                  ) : (
                    payments.map((p, i) => (
                      <tr key={p.id || i} onClick={() => openPaymentDetails(p)} style={{ borderBottom: "1px solid #E5E7EB", cursor: "pointer" }}>
                        <td style={{ ...td, whiteSpace: "nowrap" }}>
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 6, fontSize: "0.72rem", fontWeight: 700, background: p.type === "tour" ? "#E0F2FE" : "#F3E8FF", color: p.type === "tour" ? "#0369A1" : "#7E22CE", letterSpacing: "0.03em" }}>
                            {p.typeLabel}
                          </span>
                        </td>
                        <td style={{ ...td, color: "#111827", fontWeight: 600, whiteSpace: "nowrap" }}>{formatMoney(p.amount, p.currency)}</td>
                        <td style={td}><StatusBadge status={p.status} /></td>
                        <td style={{ ...td, whiteSpace: "nowrap" }}>{p.method ? p.method.replace(/_/g, " ") : "—"}</td>
                        <td style={{ ...td, maxWidth: 200 }}>
                          <div style={{ color: "#374151", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.customerName || p.customerEmail || ""}>{p.customerName || p.customerEmail || "—"}</div>
                          {p.customerName && p.customerEmail && (
                            <div style={{ fontSize: "0.75rem", color: "#9CA3AF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={p.customerEmail}>{p.customerEmail}</div>
                          )}
                        </td>
                        <td style={{ ...td, maxWidth: 240 }}>
                          <div style={{ color: "#374151", fontWeight: 500, whiteSpace: "normal", lineHeight: 1.35 }}>{p.trip || "—"}</div>
                          {(p.tripRef || p.departure) && (
                            <div style={{ fontSize: "0.75rem", color: "#9CA3AF", whiteSpace: "nowrap" }}>
                              {p.tripRef && <>Ref {p.tripRef}</>}
                              {p.tripRef && p.departure && " · "}
                              {p.departure && <>Departs {p.departure}</>}
                            </div>
                          )}
                        </td>
                        <td style={{ ...td, whiteSpace: "nowrap" }}>{p.date || "—"}</td>
                        <td style={{ ...td, textAlign: "right", position: "relative" }} onClick={(e) => e.stopPropagation()}>
                          <button onClick={(e) => toggleDropdown(`payment-${i}`, e)} aria-label="Actions" style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", fontSize: "1.1rem" }}>⋮</button>
                          <Dropdown isOpen={activeDropdown === `payment-${i}`} onClose={() => setActiveDropdown(null)} style={{ right: 0, left: "auto", width: 180, padding: 8 }}>
                            <button
                              onClick={() => { setActiveDropdown(null); openPaymentDetails(p) }}
                              style={{ width: "100%", textAlign: "left", padding: "10px 12px", background: "none", border: "none", borderRadius: 6, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontFamily: "inherit" }}
                            >
                              {t("payments.view_details", "View details")}
                            </button>
                            <button
                              onClick={() => { setActiveDropdown(null); openRefundModal(paymentsById[p.id] || p) }}
                              style={{ width: "100%", textAlign: "left", padding: "10px 12px", background: "none", border: "none", borderRadius: 6, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontFamily: "inherit" }}
                            >
                              {t("payments.refund_payment", "Refund payment")}
                            </button>
                          </Dropdown>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div style={{ padding: "14px 20px", display: "flex", justifyContent: "flex-end", alignItems: "center", background: "#fff", fontSize: "0.85rem", borderTop: "1px solid #F3F4F6" }}>
                <button
                  type="button"
                  onClick={() => navigate(TRANSACTIONS_ROUTE)}
                  style={{ background: "none", border: "none", color: "#2563EB", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 4 }}
                >
                  {t("payments.view_all_transactions", "View all transactions")} <span>→</span>
                </button>
              </div>
            </div>
          </>
        ) : activeCategory === "payment-links" ? (
          <PaymentLinksTab />
        ) : activeCategory === "payment-methods" && master ? (
          <PaymentMethodsTab showToast={showToast} />
        ) : null}
      </main>

      {/* MODALS */}
      <AnimatePresence>
        {activeModal === "record" && (
          <div style={s.overlay}>
            <form onSubmit={handleRecordPayment} style={s.modal}>
              <div style={s.modalHeader}>
                <div style={{ fontSize: "1.05rem", color: "#111827", fontWeight: 700 }}>{t("payments.record_payment", "Record payment")}</div>
                <button type="button" onClick={() => setActiveModal(null)} aria-label={t("actions.close", "Close")} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={20} /></button>
              </div>
              <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#6B7280" }}>
                  {t("payments.record_help", "Use this for money received outside the website (bank transfer, cash…). If the booking has a pending bank-transfer payment from the website, that payment is marked as paid instead of adding a second one.")}
                </p>
                <div>
                  <label style={s.label} htmlFor="rec-booking">{t("payments.booking", "Booking")}</label>
                  <select
                    id="rec-booking"
                    value={recordForm.bookingId}
                    onChange={e => {
                      const bId = e.target.value
                      const b = bookingsList.find(x => x.id === bId)
                      setRecordForm(f => ({
                        ...f,
                        bookingId: bId,
                        amount: b && Number(b.balance_due) > 0 && !f.amount ? String(b.balance_due) : f.amount,
                      }))
                    }}
                    style={s.input}
                  >
                    <option value="">{t("payments.no_booking", "No booking (standalone payment)")}</option>
                    {bookingsList.map(b => <option key={b.id} value={b.id}>{bookingOptionLabel(b)}</option>)}
                  </select>
                </div>
                {!recordForm.bookingId && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={s.label} htmlFor="rec-name">{t("payments.customer_name", "Customer name")}</label>
                      <input id="rec-name" value={recordForm.customerName} onChange={e => setRecordForm(f => ({ ...f, customerName: e.target.value }))} style={s.input} />
                    </div>
                    <div>
                      <label style={s.label} htmlFor="rec-email">{t("payments.customer_email", "Customer email")}</label>
                      <input id="rec-email" type="email" value={recordForm.customerEmail} onChange={e => setRecordForm(f => ({ ...f, customerEmail: e.target.value }))} style={s.input} />
                    </div>
                  </div>
                )}
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                  <div>
                    <label style={s.label} htmlFor="rec-amount">{t("payments.amount_received", "Amount received")}</label>
                    <input id="rec-amount" type="number" min="0.01" step="0.01" value={recordForm.amount} onChange={e => setRecordForm(f => ({ ...f, amount: e.target.value }))} style={s.input} />
                  </div>
                  <div>
                    <label style={s.label} htmlFor="rec-currency">{t("payments.currency", "Currency")}</label>
                    <select id="rec-currency" value={recordForm.currency} onChange={e => setRecordForm(f => ({ ...f, currency: e.target.value }))} style={s.input}>
                      <option value="EUR">EUR</option>
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={s.label} htmlFor="rec-method">{t("payments.method", "Method")}</label>
                  <select id="rec-method" value={recordForm.method} onChange={e => setRecordForm(f => ({ ...f, method: e.target.value }))} style={s.input}>
                    {RECORD_METHODS.map(m => <option key={m.value} value={m.value}>{t(`payments.record_method_${m.value}`, m.label)}</option>)}
                  </select>
                </div>
                <div>
                  <label style={s.label} htmlFor="rec-ref">{t("payments.reference_optional", "Reference (optional)")}</label>
                  <input id="rec-ref" value={recordForm.reference} maxLength={140} placeholder={t("payments.reference_placeholder", "e.g. bank transfer reference")} onChange={e => setRecordForm(f => ({ ...f, reference: e.target.value }))} style={s.input} />
                </div>
                {recordError && <div role="alert" style={{ fontSize: "0.82rem", fontWeight: 600, color: "#B91C1C", background: "#FEF2F2", padding: "10px 12px", borderRadius: 6 }}>{recordError}</div>}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                  <button type="button" onClick={() => setActiveModal(null)} style={s.outlineBtn}>{t("actions.cancel", "Cancel")}</button>
                  <button type="submit" disabled={recordSubmitting} style={{ ...s.primaryBtn, opacity: recordSubmitting ? 0.6 : 1, cursor: recordSubmitting ? "default" : "pointer" }}>
                    {recordSubmitting ? t("actions.saving", "Saving...") : t("payments.record_payment", "Record payment")}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {activeModal === "request" && (
          <div style={s.overlay}>
            <div style={s.modal}>
              <div style={s.modalHeader}>
                <div style={{ fontSize: "1.05rem", color: "#111827", fontWeight: 700 }}>{t("payments.request_payment", "Request payment")}</div>
                <button type="button" onClick={() => setActiveModal(null)} aria-label={t("actions.close", "Close")} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={20} /></button>
              </div>
              <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#6B7280" }}>
                  {t("payments.request_help", "Creates a Stripe payment intent or a PayPal order for a booking. To send the customer a link they can pay from, use Payment Links.")}
                </p>
                <div>
                  <label style={s.label} htmlFor="req-booking">{t("payments.booking", "Booking")}</label>
                  {bookingsList.length > 0 && (
                    <select
                      id="req-booking"
                      value={requestBookingId}
                      onChange={e => {
                        const bId = e.target.value
                        setRequestBookingId(bId)
                        const selectedBooking = bookingsList.find(b => b.id === bId)
                        if (selectedBooking) {
                          const due = Number(selectedBooking.balance_due) > 0 ? selectedBooking.balance_due : selectedBooking.total_price
                          if (due) setRequestAmount(String(due))
                        }
                      }}
                      style={{ ...s.input, marginBottom: 8 }}
                    >
                      <option value="">{t("payments.select_booking", "-- Select a booking --")}</option>
                      {bookingsList.map(b => <option key={b.id} value={b.id}>{bookingOptionLabel(b)}</option>)}
                    </select>
                  )}
                  <input
                    value={requestBookingId}
                    onChange={e => setRequestBookingId(e.target.value)}
                    placeholder={t("payments.booking_id_placeholder", "Or paste a booking ID")}
                    style={s.input}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                  <div>
                    <label style={s.label} htmlFor="req-amount">{t("payments.amount", "Amount")}</label>
                    <input id="req-amount" type="number" min="0.01" step="0.01" value={requestAmount} onChange={e => setRequestAmount(e.target.value)} style={s.input} />
                  </div>
                  <div>
                    <label style={s.label} htmlFor="req-currency">{t("payments.currency", "Currency")}</label>
                    <select id="req-currency" value={requestCurrency} onChange={e => setRequestCurrency(e.target.value)} style={s.input}>
                      <option value="EUR">EUR</option>
                      <option value="USD">USD</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={s.label} htmlFor="req-discount">{t("payments.discount_check", "Check a discount code (optional)")}</label>
                  <div style={{ display: "flex", gap: 12 }}>
                    <input id="req-discount" value={discountCode} onChange={e => setDiscountCode(e.target.value)} placeholder="e.g. SUMMER25" style={{ ...s.input, flex: 1 }} />
                    <button type="button" onClick={handleValidateDiscount} disabled={discountChecking || !discountCode.trim()} style={{ height: 42, padding: "0 20px", border: "1px solid #2563EB", borderRadius: 6, background: "#fff", color: "#2563EB", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: discountChecking ? "default" : "pointer" }}>
                      {discountChecking ? "Checking..." : "Validate"}
                    </button>
                  </div>
                  {discountResult && (
                    <div style={{ marginTop: 8, fontSize: "0.8rem", fontWeight: 600, color: discountResult.valid ? "#15803D" : "#B91C1C" }}>
                      {discountResult.valid
                        ? `Valid — ${discountResult.type === "percent" ? `${discountResult.value}% off` : `${discountResult.value} off`} (used ${discountResult.used_count}${discountResult.max_uses ? `/${discountResult.max_uses}` : ""}). Adjust the amount above if it applies.`
                        : discountResult.message}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 12 }}>
                  <button onClick={handleStripeCharge} disabled={requestSubmitting} style={{ ...s.primaryBtn, flex: 1, cursor: requestSubmitting ? "default" : "pointer" }}>
                    {requestSubmitting ? "Processing..." : "Charge via Stripe"}
                  </button>
                  <button onClick={handlePaypalOrder} disabled={requestSubmitting} style={{ ...s.outlineBtn, flex: 1, borderColor: "#2563EB", color: "#2563EB", cursor: requestSubmitting ? "default" : "pointer" }}>
                    {requestSubmitting ? "Processing..." : "Charge via PayPal"}
                  </button>
                </div>

                {requestResult && (
                  <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#F9FAFB" }}>
                    {requestResult.type === "stripe" ? (
                      <>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#15803D", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}><CheckCircle size={15} /> Stripe Payment Intent Created</div>
                        <div style={{ fontSize: "0.8rem", color: "#4B5563", wordBreak: "break-all", marginBottom: 2 }}><strong>Payment Intent ID:</strong> {requestResult.payment_intent_id}</div>
                        <div style={{ fontSize: "0.8rem", color: "#4B5563", wordBreak: "break-all" }}><strong>Client Secret:</strong> {requestResult.client_secret}</div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(requestResult.payment_intent_id || "")
                            showToast("Copied Payment Intent ID to clipboard")
                          }}
                          style={{ marginTop: 10, height: 32, padding: "0 14px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600, cursor: "pointer" }}
                        >
                          Copy Payment Intent ID
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#15803D", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}><CheckCircle size={15} /> PayPal Order {requestResult.captured ? "Captured" : "Created"}</div>
                        <div style={{ fontSize: "0.8rem", color: "#4B5563", wordBreak: "break-all" }}><strong>Order ID:</strong> {requestResult.order_id}</div>
                        <div style={{ fontSize: "0.8rem", color: "#4B5563" }}><strong>Status:</strong> {requestResult.status}</div>
                        {!requestResult.captured && (
                          <button onClick={handlePaypalCapture} disabled={requestSubmitting} style={{ marginTop: 12, height: 38, padding: "0 20px", background: "#22C55E", border: "none", borderRadius: 6, color: "#fff", fontWeight: 600, fontSize: "0.8rem", cursor: requestSubmitting ? "default" : "pointer" }}>
                            {requestSubmitting ? "Processing..." : "Capture Payment"}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeModal === "payment_details" && (() => {
          // Full details from GET /payments/{id}/details; the list row is shown while it loads.
          const detail = paymentDetail || paymentsById[selectedPaymentId]
          const cur = detail?.currency || "EUR"
          const money = (v) => (v === null || v === undefined || v === "") ? "—" : formatMoney(v, cur)
          const txt = (v) => (v === null || v === undefined || v === "") ? "—" : v
          const kind = detail?.booking_kind === "tour" ? "tour" : "trip"
          const isPaypal = String(detail?.method || "").toLowerCase() === "paypal"
          const sections = detail ? [
            { title: "Booking", rows: [
              ["Booked from", bookedLabel(kind, detail.booking_language)],
              ["Site language", languageName(detail.booking_language) || "Not recorded"],
              [kind === "tour" ? "Tour" : "Trip", txt(detail.trip_title)],
              ["Destination", txt(detail.trip_destination)],
              ["Trip reference", txt(detail.trip_ref)],
              ["Departure", detail.departure_date ? formatDateStr(detail.departure_date) : "—"],
              ["Return", detail.return_date ? formatDateStr(detail.return_date) : "—"],
              ["Travelers", txt(detail.travelers)],
              ["Package", detail.package_name ? `${detail.package_name}${detail.package_price != null ? ` (${money(detail.package_price)} per person)` : ""}` : "—"],
              ["Discount code", detail.discount_code ? `${detail.discount_code} (${detail.discount_type === "percent" ? `${detail.discount_value}%` : money(detail.discount_value)})` : "—"],
              ["Promotion password", txt(detail.promotion_password)],
              ["Booking status", txt(detail.booking_status)],
              ["Booking date", formatDateTimeStr(detail.booking_date)],
              ["Booking ID", txt(detail.booking_id)],
              ["Invoice", txt(detail.invoice_number)],
            ]},
            { title: "Customer", rows: [
              ["Name", txt(detail.customer_name)],
              ["Email", txt(detail.customer_email)],
              ["Phone", txt(detail.customer_phone)],
            ]},
            { title: "Payment", rows: [
              ["Amount", money(detail.amount)],
              ["Status", txt(detail.status)],
              ["Method", txt(detail.method)],
              [isPaypal ? "PayPal reference" : "Provider reference", txt(detail.provider_ref)],
              ...(detail.stripe_payment_intent_id ? [["Stripe payment intent", detail.stripe_payment_intent_id]] : []),
              ...(detail.stripe_checkout_session_id ? [["Stripe checkout session", detail.stripe_checkout_session_id]] : []),
              ...(detail.payment_link_id ? [["Payment link", detail.payment_link_id]] : []),
              ["Receipt", detail.receipt_url ? <a href={detail.receipt_url} target="_blank" rel="noreferrer" style={{ color: "#2563EB" }}>Open receipt</a> : "—"],
              ["Refund status", txt(detail.refund_status || "none")],
              ["Refunded (this payment)", detail.refunded_amount ? money(detail.refunded_amount) : "—"],
              ["Paid on", detail.paid_at ? formatDateTimeStr(detail.paid_at) : "Not paid yet"],
              ["Created", formatDateTimeStr(detail.created_at)],
              ["Payment ID", txt(detail.id || selectedPaymentId)],
            ]},
            ...(paymentDetail ? [{ title: "Booking totals", rows: [
              ["Trip total", money(paymentDetail.total_price)],
              ["Paid so far", money(paymentDetail.amount_paid)],
              ["Refunded", money(paymentDetail.total_refunded)],
              ["Balance due", money(paymentDetail.balance_due)],
              ["Balance due date", paymentDetail.balance_due_date ? formatDateStr(paymentDetail.balance_due_date) : "—"],
            ]}] : []),
          ] : []

          const dth = { textAlign: "left", padding: "8px 10px", fontSize: "0.72rem", color: "#9CA3AF", fontWeight: 600, borderBottom: "1px solid #F3F4F6" }
          const dtd = { padding: "8px 10px", fontSize: "0.8rem", color: "#4B5563", borderBottom: "1px solid #F9FAFB", verticalAlign: "top" }
          const heading = (title, count) => (
            <div style={{ margin: "22px 0 6px", fontSize: "0.78rem", fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {title}{count !== undefined ? ` (${count})` : ""}
            </div>
          )
          const participants = paymentDetail?.participants || []
          const bookingPayments = paymentDetail?.booking_payments || []
          const refunds = paymentDetail?.refunds || []

          return (
            <div style={s.overlay}>
              <div style={{ ...s.modal, width: 680 }}>
                <div style={s.modalHeader}>
                  <div>
                    <div style={{ fontSize: "1.05rem", color: "#4B5563", fontWeight: 700, fontFamily: "inherit" }}>Payment Details</div>
                    {detail && <div style={{ fontSize: "0.8rem", color: "#9CA3AF", marginTop: 2 }}>{bookedLabel(kind, detail.booking_language)} · {money(detail.amount)}</div>}
                  </div>
                  <button onClick={() => setActiveModal(null)} aria-label={t("actions.close", "Close")} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={20} /></button>
                </div>
                <div style={{ padding: "8px 24px 24px" }}>
                  {!detail ? (
                    <div style={{ padding: "24px 0", textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>
                      {paymentDetailLoading ? "Loading payment details…" : (paymentDetailError || "Payment data not found.")}
                    </div>
                  ) : (
                    <>
                      {paymentDetailLoading && <div style={{ padding: "8px 0", fontSize: "0.75rem", color: "#9CA3AF" }}>Loading full booking details…</div>}
                      {paymentDetailError && <div style={{ padding: "8px 0", fontSize: "0.78rem", color: "#EF4444" }}>{paymentDetailError}</div>}

                      {sections.map(sec => (
                        <div key={sec.title}>
                          {heading(sec.title)}
                          {sec.rows.map(([rowLabel, value]) => (
                            <div key={rowLabel} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "8px 0", borderBottom: "1px solid #F3F4F6" }}>
                              <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontWeight: 600, flexShrink: 0 }}>{rowLabel}</span>
                              <span style={{ fontSize: "0.85rem", color: "#4B5563", fontWeight: 500, textAlign: "right", wordBreak: "break-word" }}>{value}</span>
                            </div>
                          ))}
                        </div>
                      ))}

                      {paymentDetail && (
                        <>
                          {heading("Travelers", participants.length)}
                          {participants.length === 0 ? (
                            <div style={{ fontSize: "0.8rem", color: "#9CA3AF" }}>No traveler details were recorded for this booking.</div>
                          ) : (
                            <table style={{ width: "100%", borderCollapse: "collapse" }}>
                              <thead><tr><th style={dth}>Name</th><th style={dth}>Email</th><th style={dth}>Phone</th><th style={dth}>Add-ons</th></tr></thead>
                              <tbody>
                                {participants.map((p, i) => (
                                  <tr key={i}>
                                    <td style={dtd}>{p.name || "—"}</td>
                                    <td style={dtd}>{p.email || "—"}</td>
                                    <td style={dtd}>{p.phone || "—"}</td>
                                    <td style={dtd}>{(p.addons || []).map(a => typeof a === "string" ? a : (a?.name || "")).filter(Boolean).join(", ") || "—"}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}

                          {heading("All payments for this booking", bookingPayments.length)}
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead><tr><th style={dth}>Date</th><th style={dth}>Amount</th><th style={dth}>Method</th><th style={dth}>Status</th><th style={dth}>Reference</th></tr></thead>
                            <tbody>
                              {bookingPayments.map(bp => (
                                <tr key={bp.id} style={{ background: bp.id === detail.id ? "#F9FAFB" : "transparent" }}>
                                  <td style={dtd}>{formatDateTimeStr(bp.paid_at || bp.created_at)}</td>
                                  <td style={dtd}>{formatMoney(bp.amount, bp.currency || cur)}</td>
                                  <td style={dtd}>{bp.method || "—"}</td>
                                  <td style={dtd}>{bp.status || "—"}</td>
                                  <td style={{ ...dtd, wordBreak: "break-all" }}>{bp.provider_ref || "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          {refunds.length > 0 && (
                            <>
                              {heading("Refunds", refunds.length)}
                              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                <thead><tr><th style={dth}>Amount</th><th style={dth}>Status</th><th style={dth}>Reason</th></tr></thead>
                                <tbody>
                                  {refunds.map(r => (
                                    <tr key={r.id}>
                                      <td style={dtd}>{money(r.amount)}</td>
                                      <td style={dtd}>{r.status || "—"}</td>
                                      <td style={dtd}>{r.reason || "—"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </>
                          )}

                          {paymentDetail.booking_notes && (
                            <>
                              {heading("Booking notes")}
                              <div style={{ fontSize: "0.8rem", color: "#4B5563", whiteSpace: "pre-wrap" }}>{paymentDetail.booking_notes}</div>
                            </>
                          )}
                        </>
                      )}
                    </>
                  )}
                  {detail?.id && (
                    <button
                      onClick={() => { setActiveModal(null); openRefundModal(detail) }}
                      style={{ width: "100%", marginTop: 24, height: 42, background: "#fff", color: "#B91C1C", border: "1px solid #FCA5A5", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}
                    >
                      {t("payments.refund_this_payment", "Refund this payment")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })()}

        {activeModal === "refund" && (() => {
          const channel = refundChannel(refundMethod)
          return (
            <div style={s.overlay}>
              <div style={{ ...s.modal, width: 440 }}>
                <div style={s.modalHeader}>
                  <div>
                    <div style={{ fontSize: "1.05rem", color: "#4B5563", fontWeight: 700, fontFamily: "inherit" }}>{t("payments.refund_payment", "Refund payment")}</div>
                    <div style={{ fontSize: "0.75rem", color: "#9CA3AF", marginTop: 2, wordBreak: "break-all" }}>{t("payments.payment_id", "Payment ID")}: {refundPaymentId}</div>
                  </div>
                  <button onClick={() => setActiveModal(null)} aria-label={t("actions.close", "Close")} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={20} /></button>
                </div>
                <div style={{ padding: 24 }}>
                  {refundResult ? (
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#15803D", marginBottom: 8 }}>Refund {refundResult.status || "processed"}</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 4 }}>Refund ID: {refundResult.id}</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>Amount: {formatMoney(refundResult.amount, refundCurrency)}</div>
                    </div>
                  ) : !channel ? (
                    <div style={{ fontSize: "0.85rem", color: "#4B5563", lineHeight: 1.5 }}>
                      {t("payments.refund_outside", "This payment was not made through Stripe or PayPal, so it can't be refunded from here. Refund it from your bank account directly.")}
                      <div style={{ fontSize: "0.78rem", color: "#9CA3AF", marginTop: 8 }}>{t("payments.method", "Method")}: {refundMethod || "—"}</div>
                    </div>
                  ) : (
                    <>
                      <div style={{ fontSize: "0.78rem", color: "#6B7280", marginBottom: 16 }}>
                        {channel === "stripe" ? t("payments.refund_via_stripe", "The refund is sent through Stripe.") : t("payments.refund_via_paypal", "The refund is sent through PayPal.")}
                      </div>
                      <div style={{ marginBottom: 16 }}>
                        <label style={s.label} htmlFor="refund-amount">{t("payments.amount", "Amount")} ({refundCurrency})</label>
                        <input id="refund-amount" type="number" min="0.01" step="0.01" value={refundAmount} onChange={e => setRefundAmount(e.target.value)} style={s.input} />
                      </div>
                      <div style={{ marginBottom: 24 }}>
                        <label style={s.label} htmlFor="refund-reason">{t("payments.refund_reason", "Reason (optional)")}</label>
                        <textarea id="refund-reason" value={refundReason} onChange={e => setRefundReason(e.target.value)} placeholder="Reason for this refund..." style={{ ...s.input, height: 70, padding: 12, resize: "none" }} />
                      </div>
                      <button onClick={handleProcessRefund} disabled={refundSubmitting} style={{ ...s.primaryBtn, width: "100%", height: 42, cursor: refundSubmitting ? "default" : "pointer" }}>
                        {refundSubmitting ? "Processing..." : "Process Refund"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )
        })()}

        {/* Toast notification */}
        {toast && (
          <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 10000, background: toast.type === "error" ? "#EF4444" : "#22C55E", color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
            {toast.message}
          </div>
        )}
      </AnimatePresence>
    </DashboardShell>
  )
}
