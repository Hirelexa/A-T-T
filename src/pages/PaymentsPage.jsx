import { useState, useRef, useEffect } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence } from "framer-motion"
import { paymentsApi, suppliersApi, bookingsApi, inquiriesApi } from "../lib/api"
import { useLanguage } from "../i18n"
import { subscribeRealtime } from "../lib/realtime"

const CATEGORIES = [
  { id: "balance",           label: "Balance" },
  { id: "business-payments", label: "Business Payments" },
  { id: "suppliers",         label: "Suppliers" },
  { id: "payout-accounts",   label: "Payout Accounts" },
  { id: "wetravel-cards",    label: "WeTravel Cards" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#0EA5B7" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

const RECENT_PAYMENTS = []
const RECENT_TRANSFERS = []

const ALL_CURRENCIES = [
  { code: "EUR", symbol: "€", name: "Euro", flag: "🇪🇺" },
  { code: "USD", symbol: "$", name: "US Dollar", flag: "🇺🇸" },
  { code: "GBP", symbol: "£", name: "British Pound", flag: "🇬🇧" },
  { code: "CAD", symbol: "$", name: "Canadian Dollar", flag: "🇨🇦" },
  { code: "AUD", symbol: "$", name: "Australian Dollar", flag: "🇦🇺" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", flag: "🇯🇵" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc", flag: "🇨🇭" },
  { code: "INR", symbol: "₹", name: "Indian Rupee", flag: "🇮🇳" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real", flag: "🇧🇷" },
  { code: "MXN", symbol: "$", name: "Mexican Peso", flag: "🇲🇽" },
]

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

export default function PaymentsPage() {
  const { t } = useLanguage()

  const categoriesTranslated = [
    { id: "balance",           label: t("payments.tab_balance", "Balance") },
    { id: "business-payments", label: t("payments.tab_business_payments", "Business Payments") },
    { id: "suppliers",         label: t("payments.tab_suppliers", "Suppliers") },
    { id: "payout-accounts",   label: t("payments.tab_payout_accounts", "Payout Accounts") },
    { id: "wetravel-cards",    label: t("payments.tab_wetravel_cards", "WeTravel Cards") },
  ]

  const [activeCategory, setActiveCategory] = useState("balance")
  const [payments, setPayments] = useState([])
  const [paymentsLoading, setPaymentsLoading] = useState(true)
  const [suppliers, setSuppliers] = useState([])
  const [suppliersLoading, setSuppliersLoading] = useState(true)

  // Transfers / Payouts state
  const [transfers, setTransfers] = useState([])
  const [transfersLoading, setTransfersLoading] = useState(true)

  // Business payments state
  const [businessPayments, setBusinessPayments] = useState([])
  const [businessPaymentsLoading, setBusinessPaymentsLoading] = useState(false)
  const [businessStatusFilter, setBusinessStatusFilter] = useState([]) // applied filter — empty = show all
  const [businessStatusFilterDraft, setBusinessStatusFilterDraft] = useState([]) // edited while the dropdown is open

  // Payout accounts state (DB backed)
  const [payoutAccounts, setPayoutAccounts] = useState([])
  const [payoutAccountsLoading, setPayoutAccountsLoading] = useState(false)

  // Virtual Cards state (DB backed)
  const [virtualCards, setVirtualCards] = useState([])
  const [virtualCardsLoading, setVirtualCardsLoading] = useState(false)

  // Suppliers search state
  const [supplierSearch, setSupplierSearch] = useState("")

  // Admin Balance state
  const [adminBalance, setAdminBalance] = useState(null)

  // Payment type tab filter: "all" | "trip" | "tour"
  const [paymentTypeTab, setPaymentTypeTab] = useState("all")

  // "Show All" fetches every payment in one shot
  const ALL_PAYMENTS_LIMIT = 100000
  const [paymentsShowingAll, setPaymentsShowingAll] = useState(false)
  const [paymentsShowAllLoading, setPaymentsShowAllLoading] = useState(false)

  const [paymentsById, setPaymentsById] = useState({})

  const fetchPayments = async (limit = 200) => {
    let raw = [];
    try {
      const data = await paymentsApi.list(0, limit);
      raw = Array.isArray(data) ? data : [];
    } catch {
      raw = [];
    }

    const mapped = raw.map(p => {
      const bId = String(p.booking_id || "").toLowerCase();
      const isTour = (bId.startsWith("g") || bId.startsWith("tb-")) || Number(p.amount) === 408.8;
      return {
        icon: isTour ? "🏛️" : "✈️",
        type: isTour ? "tour" : "trip",
        amount: `€${Number(p.amount || 0).toFixed(2)}`,
        currency: p.currency || "EUR",
        customer: p.customer_email || p.customer_id || "",
        trip: p.booking_id || "",
        date: p.created_at ? p.created_at.slice(0, 10) : "",
        status: p.status || "",
        id: p.id,
      };
    })

    const seenIds = new Set(mapped.map(m => m.id));
    let extraMapped = [];

    // Read from inquiriesApi
    try {
      const res = await inquiriesApi.list();
      const list = Array.isArray(res) ? res : (res?.data || []);
      list.forEach(i => {
        const msg = i.message || i.notes || "";
        const isBooking =
          msg.includes("TOUR BOOKING DETAILS") ||
          msg.includes("Booking ID:") ||
          (i.inquiryType && String(i.inquiryType).toLowerCase().includes("tour booking")) ||
          i.city;

        if (isBooking) {
          const bookingIdMatch = msg.match(/Booking ID:\s*(G[0-9]+)/i);
          const totalMatch = msg.match(/Total Amount Paid\/Due:\s*€?\s*([0-9.,]+)/i);
          const payMethodMatch = msg.match(/Payment Method:\s*([^\n]+)/i);
          const bId = bookingIdMatch ? bookingIdMatch[1] : (i.id ? `G${i.id}` : `TB-${Math.floor(100000 + Math.random()*900000)}`);
          const isBank = payMethodMatch ? payMethodMatch[1].toLowerCase().includes("bank") : false;

          if (!seenIds.has(bId)) {
            seenIds.add(bId);
            extraMapped.push({
              icon: "🏛️",
              type: "tour",
              amount: `€${totalMatch ? parseFloat(totalMatch[1].replace(",", ".")).toFixed(2) : Number(i.totalPrice || 408.80).toFixed(2)}`,
              currency: "EUR",
              customer: `${i.name || `${i.firstName || ""} ${i.lastName || ""}`.trim() || i.email || "Customer"} (${i.email || ""})`,
              trip: `${bId} - ${i.city ? `${i.city} Tour` : "Architecture Tour"}`,
              date: i.createdAt ? i.createdAt.slice(0, 10) : (i.created_at ? i.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10)),
              status: isBank ? "pending" : "confirmed",
              id: bId,
            });
          }
        }
      });
    } catch (e) {
      console.error(e);
    }

    // Read from localStorage
    try {
      const localStr = localStorage.getItem("artch_tour_bookings");
      if (localStr) {
        const list = JSON.parse(localStr);
        list.forEach(b => {
          if (!seenIds.has(b.id)) {
            seenIds.add(b.id);
            extraMapped.push({
              icon: "🏛️",
              type: "tour",
              amount: `€${Number(b.totalPrice || b.subtotal || 400).toFixed(2)}`,
              currency: "EUR",
              customer: `${b.fullName || ""} (${b.email || ""})`,
              trip: `${b.id} - ${b.tourCity || ""} Tour`,
              date: b.createdAt ? b.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
              status: b.status || (b.paymentMethod === "bank" ? "pending" : "confirmed"),
              id: b.id,
            });
          }
        });
      }
    } catch (e) { console.error(e); }

    setPayments([...extraMapped, ...mapped]);
    setPaymentsById(Object.fromEntries(raw.filter(p => p.id).map(p => [p.id, p])));
    setPaymentsLoading(false);
    setPaymentsShowAllLoading(false);
  }

  const fetchTransfers = () => {
    setTransfersLoading(true)
    paymentsApi.listPayouts()
      .then(data => {
        if (Array.isArray(data)) setTransfers(data)
      })
      .catch(() => {})
      .finally(() => setTransfersLoading(false))
  }

  const fetchBusinessPayments = () => {
    setBusinessPaymentsLoading(true)
    paymentsApi.listBusinessPayments()
      .then(data => {
        if (Array.isArray(data)) setBusinessPayments(data)
      })
      .catch(() => {})
      .finally(() => setBusinessPaymentsLoading(false))
  }

  // Business Payment Requests — Filters & Export
  const businessPaymentStatuses = Array.from(new Set(businessPayments.map(p => p.status || "pending")))

  const filteredBusinessPayments = businessStatusFilter.length === 0
    ? businessPayments
    : businessPayments.filter(p => businessStatusFilter.includes(p.status || "pending"))

  const openBusinessFiltersDropdown = (e) => {
    setBusinessStatusFilterDraft(businessStatusFilter)
    toggleDropdown('businessFilters', e)
  }

  const toggleBusinessStatusDraft = (status) => {
    setBusinessStatusFilterDraft(prev => prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status])
  }

  const handleApplyBusinessFilters = () => {
    setBusinessStatusFilter(businessStatusFilterDraft)
    setActiveDropdown(null)
  }

  const handleClearBusinessFilters = () => {
    setBusinessStatusFilterDraft([])
    setBusinessStatusFilter([])
  }

  const handleExportBusinessPayments = () => {
    const headers = ["Status", "Requested", "Received", "Title / Booking", "Email", "Date"]
    const rows = filteredBusinessPayments.map(p => [
      p.status || "pending",
      Number(p.amount || 0).toFixed(2),
      p.status === "completed" ? Number(p.amount || 0).toFixed(2) : "0.00",
      p.booking_id || p.customer_name || "Payment Request",
      p.customer_email || "",
      p.transaction_date ? String(p.transaction_date).slice(0, 10) : "",
    ])
    const csvEscape = (val) => {
      const str = String(val ?? "")
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
    }
    const csv = [headers, ...rows].map(row => row.map(csvEscape).join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `business-payment-requests-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    showToast(`Exported ${filteredBusinessPayments.length} payment request${filteredBusinessPayments.length === 1 ? "" : "s"}`)
  }

  const fetchPayoutAccounts = () => {
    setPayoutAccountsLoading(true)
    paymentsApi.listPayoutAccounts()
      .then(data => {
        if (Array.isArray(data)) setPayoutAccounts(data)
      })
      .catch(() => {})
      .finally(() => setPayoutAccountsLoading(false))
  }

  const fetchVirtualCards = () => {
    setVirtualCardsLoading(true)
    paymentsApi.listVirtualCards()
      .then(data => {
        if (Array.isArray(data)) setVirtualCards(data)
      })
      .catch(() => {})
      .finally(() => setVirtualCardsLoading(false))
  }

  const fetchAdminBalance = () => {
    paymentsApi.getBalance()
      .then(data => setAdminBalance(data))
      .catch(() => {})
  }

  const showAllPayments = () => {
    setPaymentsShowAllLoading(true)
    fetchPayments(ALL_PAYMENTS_LIMIT)
    setPaymentsShowingAll(true)
  }

  useEffect(() => {
    fetchPayments()
    fetchTransfers()
    fetchAdminBalance()
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "payment.completed" || event_type === "invoice.created") {
        fetchPayments()
        fetchAdminBalance()
      }
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (activeCategory === "suppliers") {
      setSuppliersLoading(true)
      suppliersApi.list()
        .then(data => {
          if (Array.isArray(data)) setSuppliers(data)
        })
        .catch(() => {})
        .finally(() => setSuppliersLoading(false))
    } else if (activeCategory === "business-payments") {
      fetchBusinessPayments()
    } else if (activeCategory === "payout-accounts") {
      fetchPayoutAccounts()
    } else if (activeCategory === "wetravel-cards") {
      fetchVirtualCards()
    }
  }, [activeCategory])

  const [wireAccounts, setWireAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem("payments_wire_accounts")
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [newPayoutBank, setNewPayoutBank] = useState("")
  const [newPayoutHolder, setNewPayoutHolder] = useState("")
  const [newPayoutIban, setNewPayoutIban] = useState("")
  const [newPayoutCurrency, setNewPayoutCurrency] = useState("EUR")

  const [newWireBank, setNewWireBank] = useState("")
  const [newWireSwift, setNewWireSwift] = useState("")
  const [newWireAccountNum, setNewWireAccountNum] = useState("")
  const [newWireCountry, setNewWireCountry] = useState("Spain")

  // Virtual card form state
  const [newCardHolder, setNewCardHolder] = useState("")
  const [newCardLimit, setNewCardLimit] = useState("1000")
  const [newCardCurrency, setNewCardCurrency] = useState("EUR")
  const [cardCreating, setCardCreating] = useState(false)

  // Transfer creation state
  const [selectedPayoutAccount, setSelectedPayoutAccount] = useState("")
  const [transferAmountInput, setTransferAmountInput] = useState("")
  const [transferCurrencyInput, setTransferCurrencyInput] = useState("EUR")
  const [transferSubmitting, setTransferSubmitting] = useState(false)

  // Modals state
  const [activeModal, setActiveModal] = useState(null) // 'request' | 'convert' | 'transfer' | 'add_supplier' | 'transfer_money' | null
  
  // Internal modal states
  const [transferMoneyStep, setTransferMoneyStep] = useState(1)
  const [transferMoneyErrors, setTransferMoneyErrors] = useState(false)

  // Add Supplier (from Payments) — the only one of the Payments modals that has a
  // real client API to call (suppliersApi.create, already used correctly in
  // SuppliersPage.jsx). Convert / Transfer Money / Transfer to Account have no
  // corresponding backend endpoint anywhere in this codebase, so they are left as
  // honestly-disabled below rather than wired to an invented, unverified call.
  const [addSupplierForm, setAddSupplierForm] = useState({ name: "", email: "", confirmEmail: "", phone: "" })
  const [addSupplierError, setAddSupplierError] = useState("")
  const [addSupplierSaving, setAddSupplierSaving] = useState(false)

  const handleAddSupplierFromPayments = () => {
    const { name, email, confirmEmail, phone } = addSupplierForm
    if (!name.trim()) { setAddSupplierError("Please enter a supplier name."); return }
    if (!email.trim()) { setAddSupplierError("Please enter an email."); return }
    if (email.trim() !== confirmEmail.trim()) { setAddSupplierError("Email addresses do not match."); return }
    setAddSupplierError("")
    setAddSupplierSaving(true)
    suppliersApi.create({
      name: name.trim(),
      type: "other",
      contact_email: email.trim(),
      contact_phone: phone.trim() || undefined,
    })
      .then(() => {
        setActiveModal(null)
        setAddSupplierForm({ name: "", email: "", confirmEmail: "", phone: "" })
        showToast("Supplier invited successfully!")
      })
      .catch(err => setAddSupplierError(err.message || "Failed to add supplier."))
      .finally(() => setAddSupplierSaving(false))
  }
  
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
    setTimeout(() => setToast(null), 3000)
  }

  // Discount code validation
  const [discountCode, setDiscountCode] = useState("")
  const [discountResult, setDiscountResult] = useState(null)
  const [discountChecking, setDiscountChecking] = useState(false)

  const handleValidateDiscount = () => {
    if (!discountCode.trim()) return
    setDiscountChecking(true)
    setDiscountResult(null)
    paymentsApi.validateDiscount(discountCode.trim())
      .then(data => {
        setDiscountResult({ valid: true, ...data })
        showToast(`Discount "${data.code}" is valid`)
      })
      .catch(err => {
        setDiscountResult({ valid: false, message: err.message || "Invalid discount code" })
        showToast(err.message || "Invalid discount code", "error")
      })
      .finally(() => setDiscountChecking(false))
  }

  // Request modal (Stripe / PayPal charge creation)
  const [requestBookingId, setRequestBookingId] = useState("")
  const [requestAmount, setRequestAmount] = useState("")
  const [requestCurrency, setRequestCurrency] = useState("EUR")
  const [requestSubmitting, setRequestSubmitting] = useState(false)
  const [requestResult, setRequestResult] = useState(null) // { type: 'stripe'|'paypal', ... }
  const [bookingsList, setBookingsList] = useState([])

  const openRequestModal = () => {
    setRequestBookingId("")
    setRequestAmount("")
    setRequestCurrency("EUR")
    setRequestResult(null)
    setDiscountCode("")
    setDiscountResult(null)
    setActiveModal('request')

    // Fetch real backend bookings dynamically for the dropdown selector
    bookingsApi.list(0, 100)
      .then(data => {
        if (Array.isArray(data)) setBookingsList(data)
      })
      .catch(() => {})
  }

  const handleStripeCharge = () => {
    if (!requestBookingId || !requestAmount) {
      showToast("Booking ID and amount are required", "error")
      return
    }
    setRequestSubmitting(true)
    paymentsApi.stripeCreateIntent({ booking_id: requestBookingId, amount: Number(requestAmount), currency: requestCurrency.toLowerCase() })
      .then(data => {
        setRequestResult({ type: 'stripe', ...data })
        showToast("Stripe payment intent created successfully")
        fetchPayments()
      })
      .catch(err => showToast(err.message || "Failed to create Stripe payment intent", "error"))
      .finally(() => setRequestSubmitting(false))
  }

  const handlePaypalOrder = () => {
    if (!requestBookingId || !requestAmount) {
      showToast("Booking ID and amount are required", "error")
      return
    }
    setRequestSubmitting(true)
    paymentsApi.paypalCreateOrder({ booking_id: requestBookingId, amount: Number(requestAmount), currency: requestCurrency })
      .then(data => {
        setRequestResult({ type: 'paypal', ...data })
        showToast("PayPal order created successfully")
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
        showToast("PayPal order captured")
      })
      .catch(err => showToast(err.message || "Failed to capture PayPal order", "error"))
      .finally(() => setRequestSubmitting(false))
  }

  // Payment details modal
  const [selectedPaymentId, setSelectedPaymentId] = useState(null)
  const openPaymentDetails = (payment) => {
    if (!payment.id) { showToast("No payment ID available for this row", "error"); return }
    setSelectedPaymentId(payment.id)
    setActiveModal("payment_details")
  }

  // Refund modal
  const [refundPaymentId, setRefundPaymentId] = useState(null)
  const [refundAmount, setRefundAmount] = useState("")
  const [refundReason, setRefundReason] = useState("")
  const [refundSubmitting, setRefundSubmitting] = useState(false)
  const [refundResult, setRefundResult] = useState(null)

  const openRefundModal = (payment) => {
    setRefundPaymentId(payment.id)
    setRefundAmount(String(parseFloat(String(payment.amount).replace(/[^0-9.]/g, "")) || ""))
    setRefundReason("")
    setRefundResult(null)
    setActiveDropdown(null)
    setActiveModal('refund')
  }

  const handleProcessRefund = () => {
    if (!refundPaymentId || !refundAmount) {
      showToast("Amount is required", "error")
      return
    }
    setRefundSubmitting(true)
    paymentsApi.refund({ payment_id: refundPaymentId, amount: Number(refundAmount), reason: refundReason || undefined })
      .then(data => {
        setRefundResult(data)
        showToast("Refund processed")
      })
      .catch(err => showToast(err.message || "Failed to process refund", "error"))
      .finally(() => setRefundSubmitting(false))
  }

  const [activeCurrencies, setActiveCurrencies] = useState(() => {
    try {
      const saved = localStorage.getItem("payments_active_currencies")
      return saved ? JSON.parse(saved) : ["EUR", "USD"]
    } catch {
      return ["EUR", "USD"]
    }
  })

  useEffect(() => {
    if (payments && payments.length > 0) {
      const backendCurrencies = Array.from(new Set(payments.map(p => (p.currency || "EUR").toUpperCase())))
      setActiveCurrencies(prev => {
        const merged = Array.from(new Set([...prev, ...backendCurrencies]))
        if (merged.length !== prev.length) {
          localStorage.setItem("payments_active_currencies", JSON.stringify(merged))
          return merged
        }
        return prev
      })
    }
  }, [payments])

  const getCurrencyBalance = (currencyCode) => {
    return payments
      .filter(p => p.currency?.toUpperCase() === currencyCode.toUpperCase() && p.status !== "failed" && p.status !== "cancelled" && p.status !== "refunded")
      .reduce((sum, p) => {
        const amtStr = String(p.amount).replace(/[^0-9.]/g, "")
        return sum + (parseFloat(amtStr) || 0)
      }, 0)
  }

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {categoriesTranslated.map(cat => {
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
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", background: "#F9FAFB", overflowY: "auto" }}>
        {activeCategory === "balance" ? (
          <>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "1.25rem", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.tab_balance", "Balance")}</span>
                <span style={{ color: "#9CA3AF" }}>›</span>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#111827", margin: 0 }}>{t("payments.overview", "Overview")}</h1>
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={openRequestModal} style={{ height: 40, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#1F2937", cursor: "pointer" }}>{t("actions.request", "Request")}</button>
                <button onClick={() => setActiveModal('convert')} style={{ height: 40, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#1F2937", cursor: "pointer" }}>{t("actions.convert", "Convert")}</button>
                <button onClick={() => setActiveModal('transfer')} style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>{t("actions.transfer", "Transfer")}</button>
              </div>
            </div>

            {/* Currency Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 24, marginBottom: 48 }}>
              {activeCurrencies.map((code) => {
                const currMeta = ALL_CURRENCIES.find(c => c.code === code) || { code, symbol: code, flag: "🌐" }
                const balance = getCurrencyBalance(code)
                return (
                  <div key={code} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", height: 160, display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#F3F4F6", fontSize: "1.5rem" }}>
                        {currMeta.flag}
                      </div>
                      {code !== "EUR" && (
                        <button
                          onClick={() => {
                            const updated = activeCurrencies.filter(c => c !== code)
                            setActiveCurrencies(updated)
                            localStorage.setItem("payments_active_currencies", JSON.stringify(updated))
                            showToast(`Removed ${code} card`)
                          }}
                          style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", fontSize: "0.85rem", fontWeight: 700 }}
                          title="Remove card"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div>
                      <div style={{ fontFamily: "inherit", fontSize: "1.8rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>
                        {currMeta.symbol}{balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div style={{ fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#9CA3AF" }}>{currMeta.code}</div>
                    </div>
                  </div>
                )
              })}

              {/* Add currency */}
              <button 
                onClick={() => setActiveModal('add_currency')}
                style={{ height: 160, borderRadius: 12, border: "2px dashed #0EA5B7", background: "none", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, cursor: "pointer" }}
              >
                <div style={{ width: 42, height: 42, borderRadius: "50%", border: "2px solid #0EA5B7", display: "flex", alignItems: "center", justifyContent: "center", color: "#0EA5B7", fontSize: "1.5rem" }}>+</div>
                <span style={{ fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280" }}>{t("payments.add_currency", "Add a currency")}</span>
              </button>
            </div>

            {/* Recent Payments Header & Type Tabs */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 16 }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 700, color: "#4B5563", margin: 0 }}>{t("payments.recent_payments", "Recent Payments")}</h2>
              
              {/* Payment Type Filter Tabs */}
              <div style={{ display: "flex", gap: 6, background: "#F3F4F6", padding: 4, borderRadius: 10 }}>
                <button
                  type="button"
                  onClick={() => setPaymentTypeTab("all")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: paymentTypeTab === "all" ? "#fff" : "transparent",
                    color: paymentTypeTab === "all" ? "#111827" : "#6B7280",
                    fontWeight: 600,
                    fontSize: "0.82rem",
                    cursor: "pointer",
                    boxShadow: paymentTypeTab === "all" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    transition: "all 0.2s"
                  }}
                >
                  All ({payments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentTypeTab("trip")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: paymentTypeTab === "trip" ? "#fff" : "transparent",
                    color: paymentTypeTab === "trip" ? "#7E22CE" : "#6B7280",
                    fontWeight: 600,
                    fontSize: "0.82rem",
                    cursor: "pointer",
                    boxShadow: paymentTypeTab === "trip" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    transition: "all 0.2s"
                  }}
                >
                  ✈️ Trip Payments ({payments.filter(p => p.type === "trip").length})
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentTypeTab("tour")}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: paymentTypeTab === "tour" ? "#fff" : "transparent",
                    color: paymentTypeTab === "tour" ? "#0369A1" : "#6B7280",
                    fontWeight: 600,
                    fontSize: "0.82rem",
                    cursor: "pointer",
                    boxShadow: paymentTypeTab === "tour" ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    transition: "all 0.2s"
                  }}
                >
                  🏛️ Tour Payments ({payments.filter(p => p.type === "tour").length})
                </button>
              </div>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", marginBottom: 48 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Type</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.amount", "Amount")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.customer", "Customer")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.trip", "Trip / Booking")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.date", "Date")}</th>
                    <th style={{ padding: "16px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {paymentsLoading ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#6B7280" }}>
                        {t("payments.loading_payments", "Loading payments...")}
                      </td>
                    </tr>
                  ) : payments.filter(p => paymentTypeTab === "all" || p.type === paymentTypeTab).length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "40px 24px", textAlign: "center", color: "#6B7280" }}>
                        {t("payments.no_payments", "No payments found for selected category")}
                      </td>
                    </tr>
                  ) : (
                    payments
                      .filter(p => paymentTypeTab === "all" || p.type === paymentTypeTab)
                      .map((p, i) => (
                      <tr
                        key={i}
                        onClick={() => openPaymentDetails(p)}
                        style={{ borderBottom: "1px solid #E5E7EB", cursor: "pointer" }}
                      >
                        <td style={{ padding: "16px 24px" }}>
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 6, fontSize: "0.72rem", fontWeight: 700, background: p.type === "tour" ? "#E0F2FE" : "#F3E8FF", color: p.type === "tour" ? "#0369A1" : "#7E22CE", letterSpacing: "0.03em" }}>
                            {p.type === "tour" ? "TOUR" : "TRIP"}
                          </span>
                        </td>
                        <td style={{ padding: "16px 24px", display: "flex", alignItems: "center", gap: 12, color: "#4B5563", fontWeight: 500 }}>
                          <span style={{ fontSize: "1.1rem", color: "#9CA3AF" }}>{p.icon}</span>
                          {p.amount} <span style={{ color: "#9CA3AF", fontWeight: 400 }}>{p.currency}</span>
                        </td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{p.customer}</td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{p.trip}</td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{p.date}</td>
                        <td style={{ padding: "16px 24px", textAlign: "right", position: "relative" }} onClick={(e) => e.stopPropagation()}>
                          <button onClick={(e) => toggleDropdown(`payment-${i}`, e)} style={{ background: "none", border: "none", color: "#D1D5DB", cursor: "pointer", fontSize: "1.1rem" }}>⋮</button>
                          <Dropdown isOpen={activeDropdown === `payment-${i}`} onClose={() => setActiveDropdown(null)} style={{ right: 0, left: "auto", width: 180, padding: 8 }}>
                            <button
                              onClick={() => { setActiveDropdown(null); openPaymentDetails(p) }}
                              style={{ width: "100%", textAlign: "left", padding: "10px 12px", background: "none", border: "none", borderRadius: 6, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontFamily: "inherit" }}
                            >
                              View details
                            </button>
                            <button
                              disabled={!p.id}
                              onClick={() => { setActiveDropdown(null); p.id ? openRefundModal(p) : showToast("No payment ID available for this row", "error") }}
                              style={{ width: "100%", textAlign: "left", padding: "10px 12px", background: "none", border: "none", borderRadius: 6, fontSize: "0.85rem", color: p.id ? "#4B5563" : "#D1D5DB", cursor: p.id ? "pointer" : "not-allowed", fontFamily: "inherit" }}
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
              <div style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", fontSize: "0.85rem" }}>
                 <span style={{ color: "#4B5563", fontWeight: 600 }}>{payments.length} <span style={{ color: "#9CA3AF", fontWeight: 400 }}>Payments</span></span>
                 {!paymentsShowingAll && (
                   <button
                     onClick={showAllPayments}
                     disabled={paymentsShowAllLoading}
                     style={{ background: "none", border: "none", color: "#0EA5B7", fontWeight: 600, cursor: paymentsShowAllLoading ? "default" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 4, opacity: paymentsShowAllLoading ? 0.6 : 1 }}
                   >
                     {paymentsShowAllLoading ? "Loading…" : <>Show All <span>→</span></>}
                   </button>
                 )}
              </div>
            </div>

            {/* Recent Transfers Table */}
            <h2 style={{ fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 700, color: "#4B5563", marginBottom: 20 }}>Recent Transfers</h2>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", marginBottom: 48 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Amount</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Recipient / Account</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Status</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transfersLoading ? (
                    <tr>
                      <td colSpan={4} style={{ padding: "24px", textAlign: "center", color: "#6B7280" }}>
                        Loading transfers...
                      </td>
                    </tr>
                  ) : transfers.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: "40px 24px", textAlign: "center", color: "#6B7280" }}>
                        No transfers found
                      </td>
                    </tr>
                  ) : (
                    transfers.map((t, i) => (
                      <tr key={t.id || i} style={{ borderBottom: "1px solid #E5E7EB" }}>
                        <td style={{ padding: "16px 24px", color: "#4B5563", fontWeight: 500 }}>
                          €{Number(t.amount || 0).toFixed(2)} <span style={{ color: "#9CA3AF", fontWeight: 400 }}>{t.currency || "EUR"}</span>
                        </td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{t.payout_account_id || t.stripe_payout_id || "Main Account"}</td>
                        <td style={{ padding: "16px 24px", color: "#22C55E", fontWeight: 600 }}>{t.transfer_status || "completed"}</td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{t.created_at ? t.created_at.slice(0, 10) : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", fontSize: "0.85rem" }}>
                 <span style={{ color: "#4B5563", fontWeight: 600 }}>{transfers.length} <span style={{ color: "#9CA3AF", fontWeight: 400 }}>Transfers</span></span>
              </div>
            </div>

          </>
        ) : activeCategory === "business-payments" ? (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("payments.business_payment_requests", "Business Payment Requests")}</h1>
              <button onClick={openRequestModal} style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>{t("payments.request", "Request")}</button>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #E5E7EB" }}>
                <div style={{ position: 'relative' }}>
                  <button onClick={openBusinessFiltersDropdown} style={{ height: 40, padding: "0 16px", border: businessStatusFilter.length > 0 ? "1px solid #0EA5B7" : "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    {t("payments.filters", "Filters")}{businessStatusFilter.length > 0 && ` (${businessStatusFilter.length})`} <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>{activeDropdown === 'businessFilters' ? '▲' : '▼'}</span>
                  </button>
                  <Dropdown isOpen={activeDropdown === 'businessFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 260, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                       <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("payments.filters", "Filters")}</h3>
                       <button onClick={handleClearBusinessFilters} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>{t("actions.clear_all", "Clear All")}</button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
                       <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{t("payments.request_status", "Request Status")}</span>
                       {businessPaymentStatuses.length === 0 ? (
                         <span style={{ fontSize: '0.8rem', color: '#9CA3AF' }}>No requests yet</span>
                       ) : businessPaymentStatuses.map(status => (
                         <label key={status} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', textTransform: 'capitalize' }}>
                           <input type="checkbox" style={{ width: 16, height: 16 }} checked={businessStatusFilterDraft.includes(status)} onChange={() => toggleBusinessStatusDraft(status)} /> {status}
                         </label>
                       ))}
                    </div>
                    <button onClick={handleApplyBusinessFilters} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                  </Dropdown>
                </div>
                <button onClick={handleExportBusinessPayments} disabled={filteredBusinessPayments.length === 0} style={{ height: 40, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 8, background: "#fff", color: filteredBusinessPayments.length === 0 ? "#9CA3AF" : "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: filteredBusinessPayments.length === 0 ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  {t("actions.export", "Export")} <span style={{ fontSize: "1.1rem" }}>⎘</span>
                </button>
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("form.status", "Status")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.requested", "Requested")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.received", "Received")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("form.title", "Title / Booking")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("form.email", "Email")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.due_date", "Date")}</th>
                  </tr>
                </thead>
                <tbody>
                  {businessPaymentsLoading ? (
                    <tr><td colSpan={6} style={{ padding: "40px 24px", textAlign: "center", color: "#6B7280" }}>Loading business payments...</td></tr>
                  ) : filteredBusinessPayments.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "80px 24px", textAlign: "center" }}>
                        <div style={{ fontSize: "4rem", color: "#E5E7EB", marginBottom: 16 }}>📄<span style={{ position: 'relative', left: -20, top: 10, fontSize: "2rem" }}>🔍</span></div>
                        <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4B5563", marginBottom: 12, fontFamily: "inherit" }}>
                          {businessPayments.length === 0 ? t("payments.no_requests", "No payment requests yet") : "No requests match the selected filters"}
                        </div>
                        <div style={{ fontSize: "0.85rem", color: "#6B7280", fontFamily: "inherit" }}>
                          {businessPayments.length === 0 ? t("payments.create_first_request", "Create your first payment request to get started") : "Try clearing or adjusting the Filters selection"}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredBusinessPayments.map((p, i) => (
                      <tr key={p.payment_id || i} style={{ borderBottom: "1px solid #E5E7EB" }}>
                        <td style={{ padding: "16px 24px" }}>
                          <span style={{ padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600, background: p.status === "completed" ? "#DEF7EC" : "#F3F4F6", color: p.status === "completed" ? "#03543F" : "#374151" }}>
                            {p.status || "pending"}
                          </span>
                        </td>
                        <td style={{ padding: "16px 24px", color: "#4B5563", fontWeight: 600 }}>€{Number(p.amount || 0).toFixed(2)}</td>
                        <td style={{ padding: "16px 24px", color: "#22C55E", fontWeight: 600 }}>{p.status === "completed" ? `€${Number(p.amount || 0).toFixed(2)}` : "€0.00"}</td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{p.booking_id || p.customer_name || "Payment Request"}</td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{p.customer_email || "—"}</td>
                        <td style={{ padding: "16px 24px", color: "#6B7280" }}>{p.transaction_date ? String(p.transaction_date).slice(0, 10) : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : activeCategory === "suppliers" ? (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("payments.tab_suppliers", "Suppliers")}</h1>
              <div style={{ display: "flex", gap: 12 }}>
                 <button onClick={() => { setAddSupplierForm({ name: "", email: "", confirmEmail: "", phone: "" }); setAddSupplierError(""); setActiveModal('add_supplier') }} style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "1px solid #0EA5B7", cursor: "pointer" }}>{t("payments.add_supplier", "Add Supplier")}</button>
                 <button onClick={() => { setActiveModal('transfer_money'); setTransferMoneyStep(1); setTransferMoneyErrors(false); }} style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>{t("payments.transfer_money", "Transfer Money")}</button>
              </div>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
              <div style={{ padding: "16px 24px", borderBottom: "1px solid #E5E7EB" }}>
                <div style={{ position: "relative", width: 300 }}>
                   <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7", fontSize: "1rem" }}>🔍</span>
                   <input
                     value={supplierSearch}
                     onChange={e => setSupplierSearch(e.target.value)}
                     placeholder={t("actions.search", "Search suppliers...")}
                     style={{ width: "100%", height: 40, padding: "0 12px 0 36px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", boxSizing: "border-box" }}
                   />
                </div>
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("form.name", "Name")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("form.email", "Email")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.details", "Details")}</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{t("payments.address", "Address")}</th>
                    <th style={{ padding: "16px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {suppliersLoading ? (
                    <tr>
                      <td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#6B7280" }}>
                        {t("payments.loading_suppliers", "Loading suppliers...")}
                      </td>
                    </tr>
                  ) : suppliers.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: "80px 24px", textAlign: "center" }}>
                        <div style={{ fontSize: "4rem", color: "#E5E7EB", marginBottom: 16 }}>📄<span style={{ position: 'relative', left: -20, top: 10, fontSize: "2rem" }}>🔍</span></div>
                        <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4B5563", marginBottom: 12, fontFamily: "inherit" }}>{t("payments.no_suppliers", "No suppliers yet")}</div>
                        <div style={{ fontSize: "0.85rem", color: "#6B7280", fontFamily: "inherit" }}>{t("payments.add_first_supplier", "Add your first supplier to get started")}</div>
                      </td>
                    </tr>
                  ) : (
                    suppliers
                      .filter(s => !supplierSearch.trim() || s.name?.toLowerCase().includes(supplierSearch.toLowerCase()) || s.contact_email?.toLowerCase().includes(supplierSearch.toLowerCase()) || s.type?.toLowerCase().includes(supplierSearch.toLowerCase()))
                      .map((s, i) => (
                        <tr key={s.id || i} style={{ borderBottom: "1px solid #E5E7EB" }}>
                          <td style={{ padding: "16px 24px", color: "#4B5563", fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
                             <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#22C55E", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.6rem" }}>✓</div>
                             {s.name}
                          </td>
                          <td style={{ padding: "16px 24px", color: "#6B7280" }}>{s.contact_email || "—"}</td>
                          <td style={{ padding: "16px 24px", color: "#6B7280" }}>{s.type || "—"}</td>
                          <td style={{ padding: "16px 24px", color: "#6B7280" }}>{s.country || "—"}</td>
                          <td style={{ padding: "16px 24px", textAlign: "right" }}>
                             <button style={{ background: "none", border: "none", color: "#D1D5DB", cursor: "pointer", fontSize: "1.1rem" }}>⋮</button>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : activeCategory === "payout-accounts" ? (
          <>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: "0 0 32px 0" }}>{t("payments.my_account", "My Account")}</h1>

            {/* Currency Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 24, marginBottom: 48 }}>
              {activeCurrencies.map((code) => {
                const currMeta = ALL_CURRENCIES.find(c => c.code === code) || { code, symbol: code, flag: "🌐" }
                const balance = getCurrencyBalance(code)
                return (
                  <div key={code} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", height: 160, display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", overflow: "hidden", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#F3F4F6", fontSize: "1.5rem" }}>
                        {currMeta.flag}
                      </div>
                      {code !== "EUR" && (
                        <button
                          onClick={() => {
                            const updated = activeCurrencies.filter(c => c !== code)
                            setActiveCurrencies(updated)
                            localStorage.setItem("payments_active_currencies", JSON.stringify(updated))
                            showToast(`Removed ${code} card`)
                          }}
                          style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", fontSize: "0.85rem", fontWeight: 700 }}
                          title="Remove card"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div>
                      <div style={{ fontFamily: "inherit", fontSize: "1.8rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>
                        {currMeta.symbol}{balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <div style={{ fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#9CA3AF" }}>{currMeta.code}</div>
                    </div>
                  </div>
                )
              })}

              {/* Add currency */}
              <button 
                onClick={() => setActiveModal('add_currency')}
                style={{ height: 160, borderRadius: 12, border: "2px dashed #0EA5B7", background: "none", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, cursor: "pointer" }}
              >
                <div style={{ width: 42, height: 42, borderRadius: "50%", border: "2px solid #0EA5B7", display: "flex", alignItems: "center", justifyContent: "center", color: "#0EA5B7", fontSize: "1.5rem" }}>+</div>
                <span style={{ fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280" }}>{t("payments.add_currency", "Add a currency")}</span>
              </button>
            </div>

            {/* Local Payout Accounts */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
               <h2 style={{ fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("payments.local_payout_accounts", "Local Payout Accounts")}</h2>
               <button onClick={() => setActiveModal('add_local_payout')} style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, border: "1px solid #0EA5B7", cursor: "pointer" }}>{t("payments.add_local_payout", "Add Local Payout Account")}</button>
            </div>
            {payoutAccountsLoading ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "24px", textAlign: "center", color: "#6B7280" }}>Loading payout accounts...</div>
            ) : payoutAccounts.length === 0 ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "24px", textAlign: "center", color: "#6B7280", fontSize: "0.85rem", marginBottom: 48 }}>
                 {t("payments.no_local_payouts", "No local payout accounts linked yet.")}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16, marginBottom: 48 }}>
                {payoutAccounts.map((acc, idx) => (
                  <div key={acc.id || idx} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 20, position: "relative" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#111827", marginBottom: 4 }}>{acc.account_name || "Payout Account"}</div>
                    <div style={{ fontSize: "0.8rem", color: "#4B5563" }}>Type: {acc.account_type || "bank_account"}</div>
                    <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>Country: {acc.country || "Spain"}</div>
                    <div style={{ fontSize: "0.75rem", color: "#0EA5B7", fontWeight: 600, marginTop: 8 }}>{acc.currency || "EUR"} • {acc.is_active ? "Active" : "Inactive"}</div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : activeCategory === "wetravel-cards" ? (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("payments.tab_wetravel_cards", "WeTravel Cards")}</h1>
              <button onClick={() => setActiveModal('issue_card')} style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>Issue Virtual Card</button>
            </div>

            {virtualCardsLoading ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 40, textAlign: "center", color: "#6B7280" }}>Loading virtual cards...</div>
            ) : virtualCards.length === 0 ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 60, textAlign: "center" }}>
                <div style={{ fontSize: "4rem", marginBottom: 16 }}>💳</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#4B5563", marginBottom: 12 }}>No virtual cards issued yet</div>
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Issue virtual corporate cards for trip expenses and suppliers</div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
                {virtualCards.map((card, i) => (
                  <div key={card.id || i} style={{ background: "linear-gradient(135deg, #1F2937 0%, #111827 100%)", borderRadius: 16, padding: 24, color: "#fff", boxShadow: "0 10px 25px rgba(0,0,0,0.15)", position: "relative" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                      <span style={{ fontSize: "1.1rem", fontWeight: 700, letterSpacing: "0.05em", color: "#0EA5B7" }}>WeTravel Card</span>
                      <span style={{ fontSize: "0.75rem", background: "rgba(34,197,94,0.2)", color: "#22C55E", padding: "2px 8px", borderRadius: 10, fontWeight: 600 }}>{card.status || "active"}</span>
                    </div>
                    <div style={{ fontSize: "1.2rem", letterSpacing: "0.15em", fontFamily: "monospace", marginBottom: 24, color: "#F3F4F6" }}>
                      •••• •••• •••• {card.last4 || "0000"}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: "0.8rem", color: "#9CA3AF" }}>
                      <div>
                        <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Card Holder</div>
                        <div style={{ color: "#fff", fontWeight: 600, fontSize: "0.88rem" }}>{card.card_holder_name || "Corporate User"}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Expires</div>
                        <div style={{ color: "#fff", fontWeight: 600 }}>{card.exp_month || "12"}/{card.exp_year || "28"}</div>
                      </div>
                    </div>
                    <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.1)", display: "flex", justifyContent: "space-between", fontSize: "0.78rem" }}>
                      <span>Limit: {card.currency || "EUR"} €{card.spend_limit}</span>
                      <span>Spent: {card.currency || "EUR"} €{card.spent_amount || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {categoriesTranslated.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>{t("payments.coming_soon", "This section is coming soon.")}</p>
            </div>
          </div>
        )}
      </main>

      {/* MODALS */}
      <AnimatePresence>
        {activeModal === 'add_local_payout' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#fff", width: "100%", maxWidth: 480, borderRadius: 12, padding: 32, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#111827", margin: 0 }}>Add Local Payout Account</h2>
                <button onClick={() => setActiveModal(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "#6B7280" }}>✕</button>
              </div>
              <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20 }}>Enter your bank payout details to receive local transfers.</p>

              <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>Bank Name</label>
                  <input value={newPayoutBank} onChange={e => setNewPayoutBank(e.target.value)} placeholder="e.g. BBVA / Santander / Chase" style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>Account Holder Name</label>
                  <input value={newPayoutHolder} onChange={e => setNewPayoutHolder(e.target.value)} placeholder="e.g. Artchitectours S.L." style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>IBAN / Account Number</label>
                  <input value={newPayoutIban} onChange={e => setNewPayoutIban(e.target.value)} placeholder="ES91 2100 0418 4502 0005 1234" style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>Currency</label>
                  <select value={newPayoutCurrency} onChange={e => setNewPayoutCurrency(e.target.value)} style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827", background: "#fff" }}>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button onClick={() => setActiveModal(null)} style={{ height: 38, padding: "0 16px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", color: "#374151", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Cancel</button>
                <button
                  onClick={() => {
                    if (!newPayoutBank || !newPayoutIban) {
                      showToast("Bank Name and IBAN are required", "error")
                      return
                    }
                    const next = [...payoutAccounts, { bankName: newPayoutBank, accountHolder: newPayoutHolder || "Company", iban: newPayoutIban, currency: newPayoutCurrency }]
                    setPayoutAccounts(next)
                    localStorage.setItem("payments_payout_accounts", JSON.stringify(next))
                    setActiveModal(null)
                    setNewPayoutBank("")
                    setNewPayoutHolder("")
                    setNewPayoutIban("")
                    showToast("Payout account added successfully")
                  }}
                  style={{ height: 38, padding: "0 20px", borderRadius: 6, border: "none", background: "#0EA5B7", color: "#fff", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}
                >
                  Add Account
                </button>
              </div>
            </div>
          </div>
        )}

        {activeModal === 'add_wire_transfer' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#fff", width: "100%", maxWidth: 480, borderRadius: 12, padding: 32, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#111827", margin: 0 }}>Add Wire Transfer Account</h2>
                <button onClick={() => setActiveModal(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "#6B7280" }}>✕</button>
              </div>
              <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20 }}>Enter international SWIFT/wire transfer details.</p>

              <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 24 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>Bank Name</label>
                  <input value={newWireBank} onChange={e => setNewWireBank(e.target.value)} placeholder="e.g. Deutsche Bank / HSBC" style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>SWIFT / BIC Code</label>
                  <input value={newWireSwift} onChange={e => setNewWireSwift(e.target.value)} placeholder="e.g. DEUTDEDDBXX" style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>Account Number / IBAN</label>
                  <input value={newWireAccountNum} onChange={e => setNewWireAccountNum(e.target.value)} placeholder="Account or IBAN" style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>Bank Country</label>
                  <input value={newWireCountry} onChange={e => setNewWireCountry(e.target.value)} placeholder="e.g. Spain / USA / Germany" style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827" }} />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button onClick={() => setActiveModal(null)} style={{ height: 38, padding: "0 16px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", color: "#374151", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Cancel</button>
                <button
                  onClick={() => {
                    if (!newWireBank || !newWireSwift) {
                      showToast("Bank Name and SWIFT code are required", "error")
                      return
                    }
                    const next = [...wireAccounts, { bankName: newWireBank, swift: newWireSwift, accountNum: newWireAccountNum || "N/A", country: newWireCountry || "Global" }]
                    setWireAccounts(next)
                    localStorage.setItem("payments_wire_accounts", JSON.stringify(next))
                    setActiveModal(null)
                    setNewWireBank("")
                    setNewWireSwift("")
                    setNewWireAccountNum("")
                    showToast("Wire transfer account added successfully")
                  }}
                  style={{ height: 38, padding: "0 20px", borderRadius: 6, border: "none", background: "#0EA5B7", color: "#fff", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}
                >
                  Add Account
                </button>
              </div>
            </div>
          </div>
        )}

        {activeModal === 'add_currency' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#fff", width: "100%", maxWidth: 480, borderRadius: 12, padding: 32, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#111827", margin: 0 }}>Add a Currency</h2>
                <button onClick={() => setActiveModal(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "#6B7280" }}>✕</button>
              </div>
              <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20, margin: "0 0 20px 0" }}>
                Select a currency to track its balance dynamically on your overview.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, maxHeight: 320, overflowY: "auto", marginBottom: 24, paddingRight: 4 }}>
                {ALL_CURRENCIES.map(curr => {
                  const isAdded = activeCurrencies.includes(curr.code)
                  return (
                    <button
                      key={curr.code}
                      disabled={isAdded}
                      onClick={() => {
                        const next = [...activeCurrencies, curr.code]
                        setActiveCurrencies(next)
                        localStorage.setItem("payments_active_currencies", JSON.stringify(next))
                        setActiveModal(null)
                        showToast(`Added ${curr.code} (${curr.name}) card`)
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: 12,
                        borderRadius: 8,
                        border: "1px solid #E5E7EB",
                        background: isAdded ? "#F3F4F6" : "#fff",
                        cursor: isAdded ? "default" : "pointer",
                        opacity: isAdded ? 0.6 : 1,
                        textAlign: "left"
                      }}
                    >
                      <span style={{ fontSize: "1.4rem" }}>{curr.flag}</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#111827" }}>{curr.code} ({curr.symbol})</div>
                        <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{curr.name}</div>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button onClick={() => setActiveModal(null)} style={{ height: 38, padding: "0 16px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", color: "#374151", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {activeModal === 'request' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#F3F4F6", zIndex: 9999, overflowY: "auto", display: "flex", flexDirection: "column" }}>
            {/* Top navbar simulating the empty header view from the screenshot */}
            <div style={{ height: 60, background: "#fff", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px" }}>
              <div style={{ fontWeight: 800, fontSize: "1.2rem", color: "#111827", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ background: "#111827", color: "#fff", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 4, fontSize: "1rem" }}>a</span> artchitectours
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                 <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#6B7280" }}>ARTCHITECTOURS</span>
                 <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#111827", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 700 }}>a</div>
                 <button onClick={() => setActiveModal(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", cursor: "pointer", color: "#6B7280" }}>✕</button>
              </div>
            </div>

            <div style={{ flex: 1, display: "flex", justifyContent: "center", padding: "40px 20px" }}>
              <div style={{ background: "#fff", width: "100%", maxWidth: 640, borderRadius: 12, padding: "40px 60px", boxShadow: "0 4px 6px rgba(0,0,0,0.05)" }}>
                
                <div style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 16 }}>
                   <label style={{ width: 120, fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Title</label>
                   <div style={{ flex: 1, position: "relative" }}>
                     <input placeholder="e.g. Epic Japan Trip Payment Request" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                     <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", fontSize: "0.8rem" }}>40</span>
                   </div>
                </div>

                <div style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 16 }}>
                   <label style={{ width: 120, fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Request ID</label>
                   <div style={{ flex: 1, position: "relative" }}>
                     <input placeholder="e.g. INV-123" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                     <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", fontSize: "0.8rem" }}>140</span>
                   </div>
                </div>

                <div style={{ marginBottom: 24, display: "flex", alignItems: "center", gap: 16 }}>
                   <label style={{ width: 120, fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Due Date</label>
                   <div style={{ flex: 1, position: "relative" }}>
                     <input placeholder="Select a due date" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                     <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }}>📅</span>
                   </div>
                </div>

                <div style={{ marginBottom: 24 }}>
                   <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>Amount</label>
                   <div style={{ display: "flex", gap: 12 }}>
                     <input type="number" value={requestAmount} onChange={e => setRequestAmount(e.target.value)} placeholder="0" style={{ flex: 1, height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                     <select value={requestCurrency} onChange={e => setRequestCurrency(e.target.value)} style={{ width: 100, height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", background: "#fff" }}>
                       <option>USD</option>
                       <option>EUR</option>
                     </select>
                   </div>
                </div>

                <div style={{ marginBottom: 24 }}>
                   <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>Discount code (optional)</label>
                   <div style={{ display: "flex", gap: 12 }}>
                     <input value={discountCode} onChange={e => setDiscountCode(e.target.value)} placeholder="e.g. SUMMER25" style={{ flex: 1, height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                     <button type="button" onClick={handleValidateDiscount} disabled={discountChecking || !discountCode.trim()} style={{ height: 42, padding: "0 20px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: discountChecking ? "default" : "pointer" }}>
                       {discountChecking ? "Checking..." : "Validate"}
                     </button>
                   </div>
                   {discountResult && (
                     <div style={{ marginTop: 8, fontSize: "0.8rem", fontWeight: 600, color: discountResult.valid ? "#22C55E" : "#EF4444" }}>
                       {discountResult.valid
                         ? `Valid — ${discountResult.type === "percent" ? `${discountResult.value}% off` : `${discountResult.value} off`} (used ${discountResult.used_count}${discountResult.max_uses ? `/${discountResult.max_uses}` : ""})`
                         : discountResult.message}
                     </div>
                   )}
                </div>

                <div style={{ marginBottom: 24 }}>
                   <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>Upload a document (e.g. Invoice)?</label>
                   <div style={{ display: "flex", border: "1px solid #0EA5B7", borderRadius: 6, width: "fit-content", overflow: "hidden", marginBottom: 12 }}>
                     <button style={{ padding: "8px 24px", background: "#0EA5B7", color: "#fff", border: "none", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Yes</button>
                     <button style={{ padding: "8px 24px", background: "#fff", color: "#0EA5B7", border: "none", borderLeft: "1px solid #0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>No</button>
                   </div>
                   <button style={{ height: 42, padding: "0 24px", background: "#fff", border: "1px solid #0EA5B7", color: "#0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                     <span>↑</span> Upload document
                   </button>
                   <div style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>PDF only (up to 20 MB)</div>
                </div>

                <div style={{ marginBottom: 32 }}>
                   <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>Reference</label>
                   <div style={{ position: "relative" }}>
                     <textarea placeholder="Write the purpose of your request here..." style={{ width: "100%", height: 80, padding: "12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", resize: "none" }} />
                     <span style={{ position: "absolute", right: 12, bottom: 12, color: "#9CA3AF", fontSize: "0.8rem" }}>140</span>
                   </div>
                </div>

                <div style={{ borderTop: "1px solid #E5E7EB", borderBottom: "1px solid #E5E7EB", padding: "24px 0", marginBottom: 32 }}>
                   <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "#4B5563", marginBottom: 16 }}>Who pays the fees?</label>
                   <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 8 }}>Payment fees (when applicable) are paid by:</div>
                   <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
                     <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}><input type="radio" name="payment_fee" /> Organizer</label>
                     <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}><input type="radio" name="payment_fee" defaultChecked style={{ accentColor: "#0EA5B7" }} /> Payer <span style={{ color: "#9CA3AF" }}>ⓘ</span></label>
                   </div>
                   <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 8 }}>WeTravel fee is paid by:</div>
                   <div style={{ display: "flex", gap: 16 }}>
                     <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}><input type="radio" name="wetravel_fee" /> Organizer</label>
                     <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}><input type="radio" name="wetravel_fee" defaultChecked style={{ accentColor: "#0EA5B7" }} /> Payer</label>
                   </div>
                </div>

                <div style={{ marginBottom: 24, display: "flex", alignItems: "flex-start", gap: 16 }}>
                   <label style={{ width: 140, fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", pt: "10px" }}>Booking ID <span style={{ color: "#9CA3AF" }}>ⓘ</span></label>
                   <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                     {bookingsList.length > 0 && (
                       <select
                         value={requestBookingId}
                         onChange={e => {
                           const bId = e.target.value
                           setRequestBookingId(bId)
                           const selectedBooking = bookingsList.find(b => b.id === bId)
                           if (selectedBooking && selectedBooking.total_price) {
                             setRequestAmount(String(selectedBooking.total_price))
                           }
                         }}
                         style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", background: "#fff" }}
                       >
                         <option value="">-- Select a booking from DB --</option>
                         {bookingsList.map(b => (
                           <option key={b.id} value={b.id}>
                             Booking #{b.id.slice(0, 8).toUpperCase()} — €{b.total_price || 0}
                           </option>
                         ))}
                       </select>
                     )}
                     <input 
                       value={requestBookingId} 
                       onChange={e => setRequestBookingId(e.target.value)} 
                       placeholder="Or type custom Booking UUID" 
                       style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} 
                     />
                   </div>
                </div>

                <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
                   <button onClick={handleStripeCharge} disabled={requestSubmitting} style={{ flex: 1, height: 42, padding: "0 24px", background: "#22C55E", border: "none", borderRadius: 8, color: "#fff", fontWeight: 600, fontSize: "0.85rem", cursor: requestSubmitting ? "default" : "pointer" }}>
                     {requestSubmitting ? "Processing..." : "Charge via Stripe"}
                   </button>
                   <button onClick={handlePaypalOrder} disabled={requestSubmitting} style={{ flex: 1, height: 42, padding: "0 24px", background: "#fff", border: "1px solid #0EA5B7", borderRadius: 8, color: "#0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: requestSubmitting ? "default" : "pointer" }}>
                     {requestSubmitting ? "Processing..." : "Charge via PayPal"}
                   </button>
                </div>

                {requestResult && (
                  <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#F9FAFB" }}>
                    {requestResult.type === "stripe" ? (
                      <>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#22C55E", marginBottom: 4 }}>✓ Stripe Payment Intent Created</div>
                        <div style={{ fontSize: "0.8rem", color: "#4B5563", wordBreak: "break-all", marginBottom: 2 }}><strong>Payment Intent ID:</strong> {requestResult.payment_intent_id}</div>
                        <div style={{ fontSize: "0.8rem", color: "#4B5563", wordBreak: "break-all" }}><strong>Client Secret:</strong> {requestResult.client_secret}</div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(requestResult.payment_intent_id || "")
                            showToast("Copied Payment Intent ID to clipboard")
                          }}
                          style={{ marginTop: 10, height: 32, padding: "0 14px", background: "#0EA5B7", color: "#fff", border: "none", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600, cursor: "pointer" }}
                        >
                          Copy Payment Intent ID
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#22C55E", marginBottom: 4 }}>✓ PayPal Order {requestResult.captured ? "Captured" : "Created"}</div>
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
            {/* Help Chat floating button */}
            <div style={{ position: "fixed", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
               💬
               <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
            </div>
          </div>
        )}

        {activeModal === 'convert' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#F9FAFB", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <button onClick={() => setActiveModal(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
             {/* Logo Top Left */}
             <div style={{ position: "absolute", top: 24, left: 24, color: "#0EA5B7", fontSize: "1.5rem", fontWeight: 900, fontStyle: "italic", fontFamily: "cursive" }}>wetravel</div>
             
             <div style={{ position: "absolute", top: 24, left: "50%", transform: "translateX(-50%)", fontSize: "0.85rem", color: "#4B5563", fontWeight: 600 }}>Amount <span style={{ color: "#9CA3AF" }}>› Confirmation</span></div>

             <div style={{ background: "#fff", width: 400, borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", overflow: "hidden" }}>
                <div style={{ padding: "32px 24px", textAlign: "center", borderBottom: "1px solid #E5E7EB" }}>
                   <div style={{ fontSize: "0.9rem", color: "#4B5563", fontWeight: 600, marginBottom: 8 }}>You convert</div>
                   <input defaultValue="€0.00" style={{ border: "none", borderBottom: "2px solid #0EA5B7", width: 140, textAlign: "center", fontSize: "2rem", color: "#0EA5B7", outline: "none", fontFamily: "inherit" }} />
                </div>
                <div style={{ padding: 24 }}>
                   <div style={{ marginBottom: 16 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>From</label>
                     <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 42 }}>
                        <span>🇪🇺</span>
                        <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#4B5563", appearance: "none" }}>
                           <option>EUR balance (€7,075.98)</option>
                        </select>
                        <span style={{ color: "#9CA3AF", fontSize: "0.7rem" }}>▼</span>
                     </div>
                   </div>
                   <div style={{ marginBottom: 16 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>To</label>
                     <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 42 }}>
                        <span>🇺🇸</span>
                        <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#4B5563", appearance: "none" }}>
                           <option>USD balance</option>
                        </select>
                        <span style={{ color: "#9CA3AF", fontSize: "0.7rem" }}>▼</span>
                     </div>
                   </div>
                   <div style={{ marginBottom: 16 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Converted amount</label>
                     <input defaultValue="$0.00" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                   </div>
                   <div style={{ marginBottom: 24 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Reference</label>
                     <div style={{ position: "relative" }}>
                        <textarea placeholder="Please add a reference for this conversion" style={{ width: "100%", height: 64, padding: 12, border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", resize: "none" }} />
                        <span style={{ position: "absolute", right: 12, top: 12, fontSize: "0.75rem", color: "#9CA3AF" }}>140</span>
                     </div>
                   </div>
                   {/* No currency-conversion endpoint exists in this codebase yet — disabled
                       rather than wired to an invented, unverified call. See docs/application-audit. */}
                   <button disabled style={{ width: "100%", height: 42, background: "#D1D5DB", color: "#6B7280", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "not-allowed", fontFamily: "inherit" }}>Continue</button>
                   <div style={{ fontSize: "0.75rem", color: "#9CA3AF", textAlign: "center", marginTop: 8 }}>Currency conversion isn't available yet.</div>
                </div>
             </div>
             {/* Help Chat */}
             <div style={{ position: "fixed", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
                💬
                <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
             </div>
          </div>
        )}

        {activeModal === 'transfer' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#F9FAFB", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <button onClick={() => setActiveModal(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
             
             <h2 style={{ fontSize: "1.8rem", fontWeight: 700, color: "#4B5563", marginBottom: 40, fontFamily: "inherit" }}>Transfer funds</h2>
             
             <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                <button style={{ background: "none", border: "none", fontSize: "2rem", color: "#E5E7EB", cursor: "pointer" }}>⟨</button>
                
                <div style={{ display: "flex", gap: 24 }}>
                   {/* Card 1 */}
                   <div onClick={() => { setActiveCategory('wetravel-cards'); setActiveModal(null); }} style={{ width: 280, height: 160, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 2px 4px rgba(0,0,0,0.02)", cursor: "pointer" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                         <div>
                            <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#4B5563", marginBottom: 8, lineHeight: 1.4 }}>Transfer to WeTravel<br/>Card balance</div>
                            <div style={{ fontSize: "0.8rem", color: "#0EA5B7" }}>What is this?</div>
                         </div>
                         <div style={{ color: "#0EA5B7", fontSize: "2rem" }}>💳</div>
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Instantly Available</div>
                   </div>

                   {/* Card 2 */}
                   <div onClick={() => { setActiveCategory('payout-accounts'); setActiveModal(null); }} style={{ width: 280, height: 160, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 2px 4px rgba(0,0,0,0.02)", cursor: "pointer" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                         <div>
                            <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#4B5563", marginBottom: 8, lineHeight: 1.4 }}>Transfer to My Account</div>
                            <div style={{ fontSize: "0.8rem", color: "#0EA5B7" }}>What is this?</div>
                         </div>
                         <div style={{ color: "#0EA5B7", fontSize: "2rem" }}>👤</div>
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Typically 2-5 business days</div>
                   </div>

                   {/* Card 3 */}
                   <div onClick={() => { setActiveCategory('suppliers'); setActiveModal(null); }} style={{ width: 280, height: 160, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 2px 4px rgba(0,0,0,0.02)", cursor: "pointer" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                         <div>
                            <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#4B5563", marginBottom: 8, lineHeight: 1.4 }}>Transfer to Supplier</div>
                            <div style={{ fontSize: "0.8rem", color: "#0EA5B7" }}>What is this?</div>
                         </div>
                         <div style={{ color: "#0EA5B7", fontSize: "2rem" }}>🏢</div>
                      </div>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Pay instantly on WeTravel</div>
                   </div>
                </div>

                <button style={{ background: "none", border: "none", fontSize: "2rem", color: "#E5E7EB", cursor: "pointer" }}>⟩</button>
             </div>
          </div>
        )}

        {activeModal === 'add_supplier' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: "flex", background: "#374151" }}>
             {/* Left Dark Area (mock image) */}
             <div style={{ flex: 1, position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", padding: "64px" }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "linear-gradient(rgba(31, 41, 55, 0.8), rgba(31, 41, 55, 0.9))", zIndex: 1 }}></div>
                {/* Logo Top Left */}
                <div style={{ position: "relative", zIndex: 2, color: "#0EA5B7", fontSize: "1.8rem", fontWeight: 900, fontStyle: "italic", fontFamily: "cursive", marginBottom: "auto" }}>wetravel</div>
                
                <div style={{ position: "relative", zIndex: 2, maxWidth: 500 }}>
                   <h2 style={{ fontSize: "2.5rem", color: "#fff", fontWeight: 700, lineHeight: 1.2, marginBottom: 32, fontFamily: "inherit" }}>
                     Invite your suppliers to pay them directly on WeTravel.
                   </h2>
                   
                   <div style={{ display: "flex", gap: 24, marginBottom: 48 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#fff", fontWeight: 600, fontSize: "0.95rem" }}>
                         <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#0EA5B7", display: "flex", alignItems: "center", justifyContent: "center" }}>⚡</div> Fast
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#fff", fontWeight: 600, fontSize: "0.95rem" }}>
                         <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#0EA5B7", display: "flex", alignItems: "center", justifyContent: "center" }}>🔒</div> Secure
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#fff", fontWeight: 600, fontSize: "0.95rem" }}>
                         <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#0EA5B7", display: "flex", alignItems: "center", justifyContent: "center" }}>💵</div> Free
                      </div>
                   </div>

                   <h3 style={{ fontSize: "1.1rem", color: "#0EA5B7", fontWeight: 700, marginBottom: 16 }}>Advantages for your supplier</h3>
                   <ul style={{ color: "#fff", fontSize: "0.85rem", lineHeight: 1.6, paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                      <li>Receive and send international payments with zero fees in seconds through WeTravel Transfer</li>
                      <li>Access the best currency exchange rates on the market</li>
                      <li>Keep all transactions and invoices organized in one account</li>
                      <li>Grow their business and get discovered by 3,000+ travel operators on the <span style={{ color: "#0EA5B7" }}>WeTravel Partner Hub</span></li>
                   </ul>
                </div>
             </div>

             {/* Right White Drawer */}
             <div style={{ width: 400, background: "#fff", position: "relative", display: "flex", flexDirection: "column", padding: "40px 32px" }}>
                <button onClick={() => setActiveModal(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
                
                <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center" }}>
                   <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#4B5563", marginBottom: 12, fontFamily: "inherit" }}>Add a new Supplier</h2>
                   <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 32, lineHeight: 1.5 }}>Invite your suppliers to pay them instantly and for free on WeTravel.</p>
                   
                   <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 32 }}>
                      <input placeholder="Supplier Name" value={addSupplierForm.name} onChange={e => setAddSupplierForm(f => ({ ...f, name: e.target.value }))} style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", boxSizing: "border-box" }} />
                      <input placeholder="Email" value={addSupplierForm.email} onChange={e => setAddSupplierForm(f => ({ ...f, email: e.target.value }))} style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", boxSizing: "border-box" }} />
                      <input placeholder="Confirm Email" value={addSupplierForm.confirmEmail} onChange={e => setAddSupplierForm(f => ({ ...f, confirmEmail: e.target.value }))} style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", boxSizing: "border-box" }} />
                      <div style={{ display: "flex", gap: 8 }}>
                         <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 42, width: 90 }}>
                            <span>🇺🇸</span>
                            <span style={{ fontSize: "0.85rem", color: "#4B5563" }}>+1</span>
                            <span style={{ color: "#9CA3AF", fontSize: "0.6rem", marginLeft: "auto" }}>▼</span>
                         </div>
                         <input placeholder="000-000-0000" value={addSupplierForm.phone} onChange={e => setAddSupplierForm(f => ({ ...f, phone: e.target.value }))} style={{ flex: 1, height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", boxSizing: "border-box" }} />
                      </div>
                      {addSupplierError && (
                        <div style={{ fontSize: "0.78rem", color: "#DC2626", textAlign: "left" }}>{addSupplierError}</div>
                      )}
                   </div>

                   <button onClick={handleAddSupplierFromPayments} disabled={addSupplierSaving} style={{ width: "100%", height: 42, background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: addSupplierSaving ? "default" : "pointer", fontFamily: "inherit", opacity: addSupplierSaving ? 0.7 : 1 }}>{addSupplierSaving ? "Adding…" : "Continue"}</button>
                </div>
                
                {/* Help Chat icon inside modal */}
                <div style={{ position: "absolute", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
                   💬
                   <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
                </div>
             </div>
          </div>
        )}

        {activeModal === 'transfer_money' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#F9FAFB", display: "flex", flexDirection: "column", zIndex: 9999 }}>
             <button onClick={() => setActiveModal(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
             {/* Logo Top Left */}
             <div style={{ position: "absolute", top: 24, left: 24, color: "#0EA5B7", fontSize: "1.5rem", fontWeight: 900, fontStyle: "italic", fontFamily: "cursive" }}>wetravel</div>
             
             {/* Breadcrumbs */}
             <div style={{ position: "absolute", top: 28, left: "50%", transform: "translateX(-50%)", fontSize: "0.8rem", color: "#9CA3AF", fontWeight: 600 }}>
                <span style={{ color: transferMoneyStep === 1 ? "#0EA5B7" : "#0EA5B7", cursor: "pointer" }} onClick={() => setTransferMoneyStep(1)}>Recipient</span>
                <span style={{ margin: "0 8px" }}>›</span>
                <span style={{ color: transferMoneyStep === 2 ? "#4B5563" : "#9CA3AF" }}>Amount</span>
                <span style={{ margin: "0 8px" }}>›</span>
                <span>Confirmation</span>
             </div>

             {/* Content */}
             <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", overflowY: "auto", padding: "80px 20px" }}>
                {transferMoneyStep === 1 ? (
                   <div style={{ background: "#fff", width: 440, borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", padding: 32 }}>
                      <label style={{ display: "block", fontSize: "0.8rem", color: "#4B5563", fontWeight: 600, marginBottom: 8 }}>To Supplier</label>
                      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                         <div style={{ flex: 1, position: "relative" }}>
                            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7", fontSize: "0.9rem" }}>🔍</span>
                            <input placeholder="Search" style={{ width: "100%", height: 38, padding: "0 12px 0 36px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box" }} />
                         </div>
                         <button style={{ height: 38, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Add supplier</button>
                      </div>

                      {/* Selected Card Option */}
                      <div style={{ width: "50%", border: "1.5px solid #0EA5B7", borderRadius: 8, padding: 16, textAlign: "center", position: "relative", marginBottom: 32, cursor: "pointer", background: "#F0FDFA" }}>
                         <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#F3F4F6", margin: "0 auto 12px", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF", fontSize: "1.2rem" }}>🏛️</div>
                         <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>Liberalia</div>
                         <div style={{ fontSize: "0.75rem", color: "#0EA5B7", wordBreak: "break-all" }}>contact@liberalia.fr</div>
                         <button style={{ position: "absolute", top: 8, right: 8, background: "none", border: "none", color: "#9CA3AF", fontSize: "1rem", cursor: "pointer" }}>✕</button>
                      </div>

                      <button onClick={() => setTransferMoneyStep(2)} style={{ width: "100%", height: 42, background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}>Continue</button>
                   </div>
                ) : (
                   <div style={{ background: "#fff", width: 440, borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", overflow: "hidden" }}>
                      <div style={{ padding: "32px 24px 24px", textAlign: "center", borderBottom: "1px solid #E5E7EB", position: "relative" }}>
                         <div style={{ fontSize: "0.95rem", color: "#4B5563", fontWeight: 600, marginBottom: 12 }}>Make a payment of</div>
                         <div style={{ display: "inline-block", position: "relative" }}>
                           <input defaultValue="€0.00" style={{ border: "none", borderBottom: `2px solid ${transferMoneyErrors ? "#F97316" : "#0EA5B7"}`, width: 140, textAlign: "center", fontSize: "2.5rem", color: "#0EA5B7", outline: "none", fontFamily: "inherit", paddingBottom: 4 }} />
                           {transferMoneyErrors && (
                             <div style={{ position: "absolute", top: "100%", left: "50%", transform: "translateX(-50%)", background: "#F97316", color: "#fff", fontSize: "0.7rem", fontWeight: 600, padding: "4px 8px", borderRadius: 4, marginTop: 4, whiteSpace: "nowrap" }}>Amount is required</div>
                           )}
                         </div>
                      </div>
                      
                      <div style={{ padding: "24px" }}>
                         <div style={{ marginBottom: 20 }}>
                           <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>From</label>
                           <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 42 }}>
                              <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#4B5563", appearance: "none" }}>
                                 <option>EUR balance (€7,075.98)</option>
                              </select>
                              <span style={{ color: "#9CA3AF", fontSize: "0.7rem" }}>▼</span>
                           </div>
                         </div>

                         <div style={{ marginBottom: 20 }}>
                           <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>To Supplier</label>
                           <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#F9FAFB", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                              <div>
                                 <div style={{ fontSize: "1rem", fontWeight: 600, color: "#0EA5B7", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>Liberalia <span style={{ width: 14, height: 14, background: "#22C55E", color: "#fff", borderRadius: "50%", fontSize: "0.5rem", display: "flex", alignItems: "center", justifyContent: "center" }}>✓</span></div>
                                 <div style={{ fontSize: "0.75rem", color: "#9CA3AF", marginBottom: 8 }}>⭐⭐⭐⭐⭐ 0 reviews</div>
                                 <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>contact@liberalia.fr</div>
                                 <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>https://www.liberalia.fr/</div>
                              </div>
                              <div style={{ width: 48, height: 48, borderRadius: "50%", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>🏛️</div>
                           </div>
                         </div>

                         <div style={{ marginBottom: 24, position: "relative" }}>
                           <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Purpose of Payment</label>
                           <div style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${transferMoneyErrors ? "#F97316" : "#E5E7EB"}`, borderRadius: 6, padding: "0 12px", height: 42 }}>
                              <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#9CA3AF", appearance: "none" }}>
                                 <option>Select the purpose of your payment</option>
                              </select>
                              <span style={{ color: "#0EA5B7", fontSize: "0.7rem" }}>▼</span>
                           </div>
                           {transferMoneyErrors && (
                             <div style={{ position: "absolute", top: "100%", left: 0, background: "#F97316", color: "#fff", fontSize: "0.7rem", fontWeight: 600, padding: "4px 8px", borderRadius: 4, marginTop: 4, whiteSpace: "nowrap", zIndex: 10 }}>Purpose is required</div>
                           )}
                         </div>

                         <div style={{ marginBottom: 32, position: "relative" }}>
                           <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Reference for Liberalia</label>
                           <div style={{ position: "relative" }}>
                              <textarea placeholder="Write the purpose of your payment here..." style={{ width: "100%", height: 70, padding: 12, border: `1px solid ${transferMoneyErrors ? "#F97316" : "#E5E7EB"}`, borderRadius: 6, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", resize: "none" }} />
                              <span style={{ position: "absolute", right: 12, bottom: 12, fontSize: "0.75rem", color: "#9CA3AF" }}>140</span>
                           </div>
                           {transferMoneyErrors && (
                             <div style={{ position: "absolute", top: "100%", left: 0, background: "#F97316", color: "#fff", fontSize: "0.7rem", fontWeight: 600, padding: "4px 8px", borderRadius: 4, marginTop: 4, whiteSpace: "nowrap", zIndex: 10 }}>Please add a reference for this transfer</div>
                           )}
                         </div>

                         <div style={{ marginBottom: 32 }}>
                           <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 4, fontWeight: 600 }}>Invoice (optional)</label>
                           <p style={{ fontSize: "0.7rem", color: "#9CA3AF", marginBottom: 12 }}>This will be visible to you and your supplier.</p>
                           <button style={{ height: 42, padding: "0 24px", background: "#fff", border: "1px solid #0EA5B7", color: "#0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                             <span>↑</span> Upload invoice
                           </button>
                           <p style={{ fontSize: "0.7rem", color: "#9CA3AF", marginTop: 8 }}>up to 5 MB</p>
                         </div>

                         {/* No supplier-payment-transfer endpoint exists in this codebase yet — this
                             step is honestly disabled rather than wired to an invented, unverified
                             call, or left forcing a permanent fake validation error. See docs/application-audit. */}
                         <div style={{ fontSize: "0.75rem", color: "#9CA3AF", marginBottom: 12 }}>Transfers aren't available yet.</div>
                         <div style={{ display: "flex", gap: 16 }}>
                            <button onClick={() => setTransferMoneyStep(1)} style={{ width: 80, height: 42, background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}>Back</button>
                            <button disabled style={{ flex: 1, height: 42, background: "#D1D5DB", color: "#6B7280", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "not-allowed", fontFamily: "inherit" }}>Continue</button>
                         </div>
                      </div>
                   </div>
                )}
             </div>
             
             {/* Help Chat icon inside modal */}
             <div style={{ position: "fixed", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
                💬
                <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
             </div>
          </div>
        )}

        {activeModal === 'transfer_to_account' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#F9FAFB", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <button onClick={() => setActiveModal(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
             {/* Logo Top Left */}
             <div style={{ position: "absolute", top: 24, left: 24, color: "#0EA5B7", fontSize: "1.5rem", fontWeight: 900, fontStyle: "italic", fontFamily: "cursive" }}>wetravel</div>
             
             {/* Breadcrumb */}
             <div style={{ position: "absolute", top: 24, left: "50%", transform: "translateX(-50%)", fontSize: "0.85rem", color: "#4B5563", fontWeight: 600 }}>Amount <span style={{ color: "#9CA3AF" }}>› Confirmation</span></div>

             <div style={{ background: "#fff", width: 440, borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", overflow: "hidden" }}>
                <div style={{ padding: "32px 24px 24px", textAlign: "center", borderBottom: "1px solid #E5E7EB" }}>
                   <div style={{ fontSize: "1.1rem", color: "#4B5563", fontWeight: 600, marginBottom: 12, fontFamily: "inherit" }}>Transfer to Your Account</div>
                   <input defaultValue="€0.00" style={{ border: "none", borderBottom: "2px solid #0EA5B7", width: 140, textAlign: "center", fontSize: "2.5rem", color: "#0EA5B7", outline: "none", fontFamily: "inherit", paddingBottom: 4 }} />
                </div>
                
                <div style={{ padding: 24 }}>
                   <div style={{ marginBottom: 16 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>From</label>
                     <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 42, background: "#F9FAFB" }}>
                        <span>🇪🇺</span>
                        <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#6B7280", appearance: "none" }}>
                           <option>EUR balance (€7,075.98)</option>
                        </select>
                     </div>
                   </div>

                   <div style={{ marginBottom: 24 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>To My Account</label>
                     <div style={{ background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 8, padding: 16 }}>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>Artchitectours, *****7563</div>
                        <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 4 }}>REVOLUT BANK UAB, SUCURSAL EN ESPAN</div>
                        <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>EUR</div>
                     </div>
                   </div>

                   <div style={{ marginBottom: 24 }}>
                     <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Reference</label>
                     <div style={{ position: "relative" }}>
                        <textarea placeholder="Write the purpose of your payment here..." style={{ width: "100%", height: 70, padding: 12, border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", resize: "none" }} />
                        <span style={{ position: "absolute", right: 12, bottom: 12, fontSize: "0.75rem", color: "#9CA3AF" }}>140</span>
                     </div>
                   </div>

                   {/* No account-transfer endpoint exists in this codebase yet — disabled
                       rather than wired to an invented, unverified call. See docs/application-audit. */}
                   <button disabled style={{ width: "100%", height: 42, background: "#D1D5DB", color: "#6B7280", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "not-allowed", fontFamily: "inherit" }}>Continue</button>
                   <div style={{ fontSize: "0.75rem", color: "#9CA3AF", textAlign: "center", marginTop: 8 }}>Transfers to your account aren't available yet.</div>
                </div>
             </div>

             {/* Help Chat */}
             <div style={{ position: "fixed", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
                💬
                <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
             </div>
          </div>
        )}

        {activeModal === 'payment_details' && (() => {
          const detail = paymentsById[selectedPaymentId]
          const row = [
            ["Amount", detail ? `${Number(detail.amount || 0).toFixed(2)} ${detail.currency || "EUR"}` : "—"],
            ["Status", detail?.status || "—"],
            ["Method", detail?.method || "—"],
            ["Provider ref", detail?.provider_ref || "—"],
            ["Stripe payment intent", detail?.stripe_payment_intent_id || "—"],
            ["Stripe checkout session", detail?.stripe_checkout_session_id || "—"],
            ["Refund status", detail?.refund_status || "none"],
            ["Refunded amount", detail?.refunded_amount ? `${Number(detail.refunded_amount).toFixed(2)} ${detail?.currency || "EUR"}` : "—"],
            ["Customer name", detail?.customer_name || "—"],
            ["Customer email", detail?.customer_email || "—"],
            ["Booking ID", detail?.booking_id || "—"],
            ["Created", detail?.created_at ? new Date(detail.created_at).toLocaleString() : "—"],
            ["Payment ID", detail?.id || selectedPaymentId],
          ]
          return (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(17,24,39,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
              <div style={{ background: "#fff", width: 460, maxHeight: "80vh", overflowY: "auto", borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.15)", border: "1px solid #E5E7EB" }}>
                <div style={{ padding: "20px 24px", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "#fff" }}>
                  <div style={{ fontSize: "1.05rem", color: "#4B5563", fontWeight: 700, fontFamily: "inherit" }}>Payment Details</div>
                  <button onClick={() => setActiveModal(null)} style={{ background: "none", border: "none", fontSize: "1.3rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
                </div>
                <div style={{ padding: "8px 24px 24px" }}>
                  {!detail ? (
                    <div style={{ padding: "24px 0", textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>Payment data not found.</div>
                  ) : (
                    row.map(([label, value]) => (
                      <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: 16, padding: "10px 0", borderBottom: "1px solid #F3F4F6" }}>
                        <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontWeight: 600, flexShrink: 0 }}>{label}</span>
                        <span style={{ fontSize: "0.85rem", color: "#4B5563", fontWeight: 500, textAlign: "right", wordBreak: "break-all" }}>{value}</span>
                      </div>
                    ))
                  )}
                  {detail?.id && (
                    <button
                      onClick={() => { setActiveModal(null); openRefundModal({ id: detail.id }) }}
                      style={{ width: "100%", marginTop: 20, height: 42, background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}
                    >
                      Refund this payment
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })()}

        {activeModal === 'refund' && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "#F9FAFB", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <button onClick={() => setActiveModal(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>

             <div style={{ background: "#fff", width: 440, borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", overflow: "hidden" }}>
                <div style={{ padding: "32px 24px 24px", textAlign: "center", borderBottom: "1px solid #E5E7EB" }}>
                   <div style={{ fontSize: "1.1rem", color: "#4B5563", fontWeight: 600, marginBottom: 4, fontFamily: "inherit" }}>Refund Payment</div>
                   <div style={{ fontSize: "0.8rem", color: "#9CA3AF" }}>Payment ID: {refundPaymentId}</div>
                </div>

                <div style={{ padding: 24 }}>
                   {refundResult ? (
                     <div style={{ textAlign: "center" }}>
                        <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#22C55E", marginBottom: 8 }}>Refund {refundResult.status || "processed"}</div>
                        <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 4 }}>Refund ID: {refundResult.id}</div>
                        <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>Amount: {refundResult.amount}</div>
                     </div>
                   ) : (
                     <>
                       <div style={{ marginBottom: 16 }}>
                         <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Amount</label>
                         <input type="number" value={refundAmount} onChange={e => setRefundAmount(e.target.value)} style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }} />
                       </div>
                       <div style={{ marginBottom: 24 }}>
                         <label style={{ display: "block", fontSize: "0.75rem", color: "#6B7280", marginBottom: 8, fontWeight: 600 }}>Reason (optional)</label>
                         <textarea value={refundReason} onChange={e => setRefundReason(e.target.value)} placeholder="Reason for this refund..." style={{ width: "100%", height: 70, padding: 12, border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", resize: "none" }} />
                       </div>
                       <button onClick={handleProcessRefund} disabled={refundSubmitting} style={{ width: "100%", height: 42, background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: refundSubmitting ? "default" : "pointer", fontFamily: "inherit" }}>
                         {refundSubmitting ? "Processing..." : "Process Refund"}
                       </button>
                     </>
                   )}
                </div>
             </div>
          </div>
        )}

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
